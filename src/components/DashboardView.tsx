import {
  CheckCircle2,
  Clock,
  HelpCircle,
  UserCheck,
  UserMinus,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { DashboardData } from '../types/hr.ts';
import { formatMoney, formatMonthLabel, formatReadableDate } from '../utils/format.ts';
import { EmployeeAvatar } from './EmployeeAvatar.tsx';
import { DepartmentPayrollChart, MonthlyAttendanceChart } from './SimpleCharts.tsx';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  currencySymbol: string;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onNavigate: (tab: 'dashboard' | 'employees' | 'attendance' | 'salary' | 'reports') => void;
}

export function DashboardView({
  data,
  loading,
  currencySymbol,
  selectedDate,
  onDateChange,
  onNavigate,
}: DashboardViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 h-32 animate-pulse" />
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 h-72 animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <p className="text-slate-600">Could not load dashboard summary. Please refresh the page.</p>
      </div>
    );
  }

  const attendancePct =
    data.totalEmployees > 0
      ? Math.round((data.presentToday / data.totalEmployees) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Welcome / Overview Banner with Soft Blue Gradient */}
      <div className="bg-gradient-to-r from-blue-50 via-sky-50/70 to-white border border-blue-200/80 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="text-xs font-semibold text-blue-700 tracking-wide">
            {formatReadableDate(selectedDate)} · {formatMonthLabel(data.month)} Payroll Cycle
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {data.presentToday} of {data.totalEmployees} team members present today ({attendancePct}%)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Everything is up to date. Mark daily attendance or review salary estimates in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="flex items-center gap-2 text-sm text-slate-700 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
              className="py-1 text-sm font-semibold bg-transparent text-slate-900 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="min-h-[44px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => onNavigate('employees')}
            className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 text-sm font-semibold rounded-xl border border-blue-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add Employee
          </button>
        </div>
      </div>

      {/* 5 Main KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-600">Total Employees</span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 inline-flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {data.totalEmployees}
          </div>
          <div className="mt-2 text-xs text-slate-500">Active staff in directory</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-600">Present Today</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 inline-flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-emerald-700 tabular-nums">
            {data.presentToday}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {attendancePct}% attendance rate
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-600">Absent Today</span>
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 inline-flex items-center justify-center shrink-0">
              <UserMinus className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-rose-600 tabular-nums">
            {data.absentToday}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {data.unmarkedToday > 0 ? `${data.unmarkedToday} unmarked today` : 'All staff marked'}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-600">On Leave</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 inline-flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-amber-600 tabular-nums">
            {data.leaveToday}
          </div>
          <div className="mt-2 text-xs text-slate-500">Approved or planned leave</div>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl p-5 shadow-sm shadow-blue-600/20 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-blue-100">Est. Monthly Payroll</span>
            <span className="w-9 h-9 rounded-xl bg-white/15 text-white inline-flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-white tabular-nums">
            {formatMoney(data.estimatedMonthlyPayroll, currencySymbol)}
          </div>
          <div className="mt-2 text-xs text-blue-100 tabular-nums">
            Base {formatMoney(data.baseMonthlyPayroll, currencySymbol)} · −
            {formatMoney(data.totalMonthlyDeductions, currencySymbol)}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daily Attendance Trend ({formatMonthLabel(data.month)})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Day-by-day attendance counts recorded this month
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Reports
            </button>
          </div>
          <MonthlyAttendanceChart data={data.dailyTrend} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Payroll by Department</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly base salary share across teams
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('salary')}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Salary Calculator
            </button>
          </div>
          <DepartmentPayrollChart
            data={data.departmentBreakdown}
            currencySymbol={currencySymbol}
          />
        </div>
      </div>

      {/* Excel-like Today's Attendance Snapshot Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-slate-50 to-blue-50/40">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Attendance Sheet — {formatReadableDate(selectedDate)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quick spreadsheet view of every employee&apos;s status for the selected date
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="min-h-[38px] px-4 py-2 bg-white border border-slate-300 hover:border-blue-300 hover:bg-blue-50/50 text-slate-800 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit This Sheet
          </button>
        </div>

        {data.todaySnapshot.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600 mb-4">No employees added yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="min-h-[42px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              Add First Employee
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Status</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Note</th>
                  <th className="py-3 px-4 text-right">Monthly Salary</th>
                </tr>
              </thead>
              <tbody>
                {data.todaySnapshot.map((row) => (
                  <tr
                    key={row.employee_id}
                    className="even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {row.employee_code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar name={row.name} />
                        <span>{row.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {row.department}
                    </td>
                    <td className="py-3 px-4 border-r border-slate-100 whitespace-nowrap">
                      {row.status === 'Present' && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          Present
                        </span>
                      )}
                      {row.status === 'Absent' && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                          <XCircle className="w-4 h-4 shrink-0" />
                          Absent
                        </span>
                      )}
                      {row.status === 'Leave' && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                          <Clock className="w-4 h-4 shrink-0" />
                          Leave
                        </span>
                      )}
                      {row.status === 'Unmarked' && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-400">
                          <HelpCircle className="w-4 h-4 shrink-0" />
                          Not Marked
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 border-r border-slate-100">
                      {row.note || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatMoney(row.monthly_salary, currencySymbol)}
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
