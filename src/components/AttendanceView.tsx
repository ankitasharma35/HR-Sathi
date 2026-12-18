import { useEffect, useState } from 'react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Save, XCircle } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, Employee } from '../types/hr.ts';
import { formatReadableDate, getTodayDate, shiftDate } from '../utils/format.ts';
import { AttendanceStatusBadge } from './AttendanceStatusBadge.tsx';
import { EmployeeAvatar } from './EmployeeAvatar.tsx';

interface AttendanceRowDraft {
  employee_id: number;
  employee_code: string;
  name: string;
  department: string;
  status: AttendanceStatus;
  note: string;
  wasUnmarked: boolean;
}

interface AttendanceViewProps {
  employees: Employee[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  onSaved: () => Promise<void>;
}

export function AttendanceView({
  employees,
  selectedDate,
  onDateChange,
  onSaved,
}: AttendanceViewProps) {
  const [drafts, setDrafts] = useState<AttendanceRowDraft[]>([]);
  const [loadingSheet, setLoadingSheet] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Saved history records state
  const [historyMonth, setHistoryMonth] = useState(selectedDate.slice(0, 7));
  const [historyEmployeeId, setHistoryEmployeeId] = useState<string>('All');
  const [historyStatus, setHistoryStatus] = useState<string>('All');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  async function loadSheet(date: string) {
    setLoadingSheet(true);
    setSaveMessage('');
    try {
      const res = await fetch(`/api/attendance?date=${encodeURIComponent(date)}`);
      const data = await res.json();
      const rows = (data.rows ?? []) as Array<{
        employee_id: number;
        employee_code: string;
        name: string;
        department: string;
        status: AttendanceStatus | 'Unmarked';
        note: string;
      }>;
      setDrafts(
        rows.map((r) => ({
          employee_id: r.employee_id,
          employee_code: r.employee_code,
          name: r.name,
          department: r.department,
          status: r.status === 'Unmarked' ? 'Present' : r.status,
          note: r.note ?? '',
          wasUnmarked: r.status === 'Unmarked',
        }))
      );
    } finally {
      setLoadingSheet(false);
    }
  }

  async function loadHistory() {
    setLoadingHistory(true);
    try {
      const params = new URLSearchParams();
      if (historyMonth) params.set('month', historyMonth);
      if (historyEmployeeId !== 'All') params.set('employeeId', historyEmployeeId);
      if (historyStatus !== 'All') params.set('status', historyStatus);
      const res = await fetch(`/api/attendance/records?${params.toString()}`);
      const data = await res.json();
      setRecords(Array.isArray(data) ? data : []);
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    loadSheet(selectedDate);
  }, [selectedDate, employees.length]);

  useEffect(() => {
    loadHistory();
  }, [historyMonth, historyEmployeeId, historyStatus]);

  function setRowStatus(employeeId: number, status: AttendanceStatus) {
    setSaveMessage('');
    setDrafts((prev) =>
      prev.map((row) =>
        row.employee_id === employeeId ? { ...row, status, wasUnmarked: false } : row
      )
    );
  }

  function setRowNote(employeeId: number, note: string) {
    setSaveMessage('');
    setDrafts((prev) =>
      prev.map((row) => (row.employee_id === employeeId ? { ...row, note } : row))
    );
  }

  function markAllPresent() {
    setSaveMessage('');
    setDrafts((prev) =>
      prev.map((row) => ({ ...row, status: 'Present', wasUnmarked: false }))
    );
  }

  async function handleSave() {
    if (drafts.length === 0) return;
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          records: drafts.map((d) => ({
            employee_id: d.employee_id,
            status: d.status,
            note: d.note,
          })),
        }),
      });
      if (res.ok) {
        setDrafts((prev) => prev.map((d) => ({ ...d, wasUnmarked: false })));
        setSaveMessage(`Attendance saved for ${formatReadableDate(selectedDate)}.`);
        await Promise.all([loadHistory(), onSaved()]);
      }
    } finally {
      setSaving(false);
    }
  }

  const totalDrafts = Math.max(1, drafts.length);
  const presentCount = drafts.filter((d) => d.status === 'Present').length;
  const absentCount = drafts.filter((d) => d.status === 'Absent').length;
  const leaveCount = drafts.filter((d) => d.status === 'Leave').length;

  return (
    <div className="space-y-6">
      {/* Daily Marking Controls */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onDateChange(shiftDate(selectedDate, -1))}
            className="min-h-[42px] px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            aria-label="Select attendance date"
            className="min-h-[42px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-semibold bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="button"
            onClick={() => onDateChange(shiftDate(selectedDate, 1))}
            className="min-h-[42px] px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDateChange(getTodayDate())}
            className="min-h-[42px] px-4 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl text-sm font-semibold text-blue-700 cursor-pointer"
          >
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={markAllPresent}
            className="min-h-[42px] px-4 py-2 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-slate-800 text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4 text-emerald-600" />
            Mark All Present
          </button>

          <button
            type="button"
            disabled={saving || drafts.length === 0}
            onClick={handleSave}
            className="min-h-[44px] px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/15 inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 text-sm font-semibold text-emerald-800 flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* Attendance Sheet Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daily Attendance Sheet — {formatReadableDate(selectedDate)}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click Present, Absent, or Leave for each person, then press Save Attendance
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 tabular-nums bg-white px-3.5 py-2 rounded-xl border border-slate-200">
              <span>
                Present: <strong className="text-emerald-700">{presentCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                Leave: <strong className="text-amber-600">{leaveCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                Absent: <strong className="text-rose-600">{absentCount}</strong>
              </span>
            </div>
          </div>

          {/* Visual breakdown strip */}
          {drafts.length > 0 && (
            <div className="h-2 w-full rounded-full overflow-hidden bg-slate-200 flex">
              <div
                className="bg-emerald-500 transition-all duration-200"
                style={{ width: `${(presentCount / totalDrafts) * 100}%` }}
              />
              <div
                className="bg-amber-400 transition-all duration-200"
                style={{ width: `${(leaveCount / totalDrafts) * 100}%` }}
              />
              <div
                className="bg-rose-500 transition-all duration-200"
                style={{ width: `${(absentCount / totalDrafts) * 100}%` }}
              />
            </div>
          )}
        </div>

        {loadingSheet ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading attendance sheet...</div>
        ) : drafts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No employees found. Add employees first to mark attendance.
          </div>
        ) : (
          <>
            {/* Mobile Touch-First Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {drafts.map((row) => (
                <div key={row.employee_id} className="p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <EmployeeAvatar name={row.name} />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{row.name}</div>
                        <div className="text-xs text-slate-500 truncate">
                          <span className="font-mono">{row.employee_code}</span> · {row.department}
                        </div>
                      </div>
                    </div>
                    <AttendanceStatusBadge status={row.wasUnmarked ? 'Unmarked' : row.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRowStatus(row.employee_id, 'Present')}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        row.status === 'Present'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setRowStatus(row.employee_id, 'Absent')}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        row.status === 'Absent'
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      Absent
                    </button>
                    <button
                      type="button"
                      onClick={() => setRowStatus(row.employee_id, 'Leave')}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        row.status === 'Leave'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      Leave
                    </button>
                  </div>

                  <input
                    type="text"
                    value={row.note}
                    onChange={(e) => setRowNote(row.employee_id, e.target.value)}
                    placeholder="Add note (optional)..."
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
                  />
                </div>
              ))}
            </div>

            {/* Desktop Excel-Style Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Current Status</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Mark Attendance</th>
                  <th className="py-3 px-4">Optional Note</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((row) => (
                  <tr
                    key={row.employee_id}
                    className="even:bg-slate-50/40 hover:bg-blue-50/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 border-r border-slate-100 whitespace-nowrap">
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
                    <td className="py-2.5 px-4 border-r border-slate-100 whitespace-nowrap">
                      <AttendanceStatusBadge status={row.wasUnmarked ? 'Unmarked' : row.status} />
                    </td>
                    <td className="py-2.5 px-4 border-r border-slate-100 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setRowStatus(row.employee_id, 'Present')}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            row.status === 'Present'
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => setRowStatus(row.employee_id, 'Absent')}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            row.status === 'Absent'
                              ? 'bg-rose-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Absent
                        </button>
                        <button
                          type="button"
                          onClick={() => setRowStatus(row.employee_id, 'Leave')}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            row.status === 'Leave'
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Leave
                        </button>
                      </div>
                    </td>
                    <td className="py-2 px-4 min-w-[200px]">
                      <input
                        type="text"
                        value={row.note}
                        onChange={(e) => setRowNote(row.employee_id, e.target.value)}
                        placeholder="Add note (optional)..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Saved Attendance Records History */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Saved Attendance Records</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse past attendance entries by month, employee, or status
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="month"
              value={historyMonth}
              onChange={(e) => setHistoryMonth(e.target.value)}
              aria-label="Filter records by month"
              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={historyEmployeeId}
              onChange={(e) => setHistoryEmployeeId(e.target.value)}
              aria-label="Filter records by employee"
              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={String(emp.id)}>
                  {emp.name} ({emp.employee_code})
                </option>
              ))}
            </select>
            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value)}
              aria-label="Filter records by status"
              className="px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
            </select>
          </div>
        </div>

        {loadingHistory ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading saved records...</div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No saved attendance records match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[420px]">
            <table className="sheet-table text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-blue-50 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">Date</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Status</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Note</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr
                    key={`${rec.date}-${rec.employee_id}`}
                    className="even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {rec.employee_code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      {rec.employee_name}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 border-r border-slate-100 whitespace-nowrap">
                      {rec.department}
                    </td>
                    <td className="py-2.5 px-4 border-r border-slate-100 whitespace-nowrap">
                      <AttendanceStatusBadge status={rec.status} />
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 border-r border-slate-100">
                      {rec.note || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDateChange(rec.date)}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 cursor-pointer"
                      >
                        Edit Day
                      </button>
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
