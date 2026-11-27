import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import type { AttendanceRecord, EmployeeSalaryRow, SalarySettings } from '../types/hr.ts';
import {
  downloadCsvFile,
  downloadExcelFile,
  formatMoney,
  formatMonthLabel,
} from '../utils/format.ts';
import { EmployeeAvatar } from './EmployeeAvatar.tsx';

interface ReportsViewProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
}

export function ReportsView({ selectedMonth, onMonthChange }: ReportsViewProps) {
  const [activeReport, setActiveReport] = useState<'attendance' | 'salary'>('attendance');
  const [deptFilter, setDeptFilter] = useState('All');

  const [salaryRows, setSalaryRows] = useState<EmployeeSalaryRow[]>([]);
  const [settings, setSettings] = useState<SalarySettings | null>(null);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [salRes, attRes] = await Promise.all([
          fetch(`/api/salary-summary?month=${encodeURIComponent(selectedMonth)}`),
          fetch(`/api/attendance/records?month=${encodeURIComponent(selectedMonth)}`),
        ]);
        const salData = await salRes.json();
        const attData = await attRes.json();
        if (!active) return;
        setSalaryRows(Array.isArray(salData.rows) ? salData.rows : []);
        setSettings(salData.settings ?? null);
        setAttendanceLogs(Array.isArray(attData) ? attData : []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedMonth]);

  const currencySymbol = settings?.currency_symbol ?? '$';

  const departments = useMemo(() => {
    const set = new Set<string>();
    salaryRows.forEach((r) => set.add(r.department));
    return Array.from(set).sort();
  }, [salaryRows]);

  const filteredSalaryRows = useMemo(
    () => salaryRows.filter((r) => deptFilter === 'All' || r.department === deptFilter),
    [salaryRows, deptFilter]
  );

  const filteredAttendanceLogs = useMemo(
    () => attendanceLogs.filter((r) => deptFilter === 'All' || r.department === deptFilter),
    [attendanceLogs, deptFilter]
  );

  function buildAttendanceExportData() {
    return filteredSalaryRows.map((r) => {
      const total = r.present_days + r.absent_days + r.leave_days;
      const rate = total > 0 ? Math.round((r.present_days / total) * 100) : 0;
      return {
        'Employee ID': r.employee_code,
        'Employee Name': r.name,
        Department: r.department,
        Month: selectedMonth,
        'Present Days': r.present_days,
        'Leave Days': r.leave_days,
        'Absent Days': r.absent_days,
        'Total Recorded Days': total,
        'Attendance Rate (%)': rate,
      };
    });
  }

  function buildSalaryExportData() {
    return filteredSalaryRows.map((r) => ({
      'Employee ID': r.employee_code,
      'Employee Name': r.name,
      Department: r.department,
      Month: selectedMonth,
      'Monthly Base Salary': r.monthly_salary,
      'Present Days': r.present_days,
      'Leave Days': r.leave_days,
      'Absent Days': r.absent_days,
      'Estimated Deductions': r.total_deductions,
      'Final Estimated Salary': r.final_estimated_salary,
    }));
  }

  function handleDownloadExcel() {
    if (activeReport === 'attendance') {
      const rows = buildAttendanceExportData();
      if (rows.length === 0) return;
      downloadExcelFile(
        rows,
        'Monthly Attendance',
        `EasyHR_Attendance_Report_${selectedMonth}.xlsx`
      );
    } else {
      const rows = buildSalaryExportData();
      if (rows.length === 0) return;
      downloadExcelFile(
        rows,
        'Salary Report',
        `EasyHR_Salary_Report_${selectedMonth}.xlsx`
      );
    }
  }

  function handleDownloadCsv() {
    if (activeReport === 'attendance') {
      const rows = buildAttendanceExportData();
      if (rows.length === 0) return;
      downloadCsvFile(rows, `EasyHR_Attendance_Report_${selectedMonth}.csv`);
    } else {
      const rows = buildSalaryExportData();
      if (rows.length === 0) return;
      downloadCsvFile(rows, `EasyHR_Salary_Report_${selectedMonth}.csv`);
    }
  }

  function handleDownloadDetailedDailyCsv() {
    if (filteredAttendanceLogs.length === 0) return;
    const rows = filteredAttendanceLogs.map((log) => ({
      Date: log.date,
      'Employee ID': log.employee_code ?? '',
      'Employee Name': log.employee_name ?? '',
      Department: log.department ?? '',
      Status: log.status,
      Note: log.note ?? '',
    }));
    downloadExcelFile(rows, 'Daily Logs', `EasyHR_Daily_Attendance_Logs_${selectedMonth}.xlsx`);
  }

  return (
    <div className="space-y-6">
      {/* Controls & Download Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Report Selector */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveReport('attendance')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeReport === 'attendance'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Attendance Report
            </button>
            <button
              type="button"
              onClick={() => setActiveReport('salary')}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeReport === 'salary'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Employee Salary Report
            </button>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            aria-label="Report month"
            className="min-h-[42px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter report by department"
            className="min-h-[42px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={filteredSalaryRows.length === 0}
            onClick={handleDownloadExcel}
            className="min-h-[44px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/15 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Excel (.xlsx)
          </button>

          <button
            type="button"
            disabled={filteredSalaryRows.length === 0}
            onClick={handleDownloadCsv}
            className="min-h-[44px] px-5 py-2.5 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 border border-blue-200 text-sm font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Report Preview Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {activeReport === 'attendance'
                ? `Monthly Attendance Report — ${formatMonthLabel(selectedMonth)}`
                : `Employee Salary Report — ${formatMonthLabel(selectedMonth)}`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeReport === 'attendance'
                ? 'Employee summary of Present, Leave, and Absent days for the month'
                : 'Complete monthly salary summary including attendance deductions and final estimated pay'}
            </p>
          </div>

          {activeReport === 'attendance' && filteredAttendanceLogs.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadDetailedDailyCsv}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-semibold text-blue-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Daily Log Sheet (.xlsx)
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Preparing report...</div>
        ) : filteredSalaryRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No employee records found for this selection.
          </div>
        ) : activeReport === 'attendance' ? (
          <div className="overflow-x-auto">
            <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Present Days</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Leave Days</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Absent Days</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Recorded Days</th>
                  <th className="py-3 px-4 text-right">Attendance Rate</th>
                </tr>
              </thead>
              <tbody>
                {filteredSalaryRows.map((r) => {
                  const total = r.present_days + r.absent_days + r.leave_days;
                  const rate = total > 0 ? Math.round((r.present_days / total) * 100) : 0;
                  return (
                    <tr
                      key={r.employee_id}
                      className="even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 border-r border-slate-100 whitespace-nowrap">
                        {r.employee_code}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <EmployeeAvatar name={r.name} />
                          <span>{r.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 border-r border-slate-100 whitespace-nowrap">
                        {r.department}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 border-r border-slate-100">
                        {r.present_days}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-600 border-r border-slate-100">
                        {r.leave_days}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-rose-600 border-r border-slate-100">
                        {r.absent_days}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 border-r border-slate-100">
                        {total}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-blue-800">
                        {rate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Monthly Salary</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Absent Days</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Est. Deductions</th>
                  <th className="py-3 px-4 text-right">Final Estimated Salary</th>
                </tr>
              </thead>
              <tbody>
                {filteredSalaryRows.map((r) => (
                  <tr
                    key={r.employee_id}
                    className="even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {r.employee_code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar name={r.name} />
                        <span>{r.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {r.department}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 border-r border-slate-100 whitespace-nowrap">
                      {formatMoney(r.monthly_salary, currencySymbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-rose-600 border-r border-slate-100">
                      {r.absent_days}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600 border-r border-slate-100 whitespace-nowrap">
                      -{formatMoney(r.total_deductions, currencySymbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-blue-900 bg-blue-50/40 whitespace-nowrap">
                      {formatMoney(r.final_estimated_salary, currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
