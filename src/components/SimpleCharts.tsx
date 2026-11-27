import { useState } from 'react';
import { formatMoney } from '../utils/format.ts';

interface DailyPoint {
  date: string;
  label: string;
  present: number;
  absent: number;
  leave: number;
}

export function MonthlyAttendanceChart({ data }: { data: DailyPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        No attendance data recorded for this month yet.
      </div>
    );
  }

  const maxTotal = Math.max(
    1,
    ...data.map((d) => d.present + d.absent + d.leave)
  );

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-5 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-blue-600 inline-block" />
            Present
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
            Leave
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
            Absent
          </span>
        </div>

        <div className="text-xs text-slate-600 tabular-nums min-h-[22px] flex items-center">
          {hovered ? (
            <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-medium">
              {hovered.date} · Present {hovered.present} · Leave {hovered.leave} · Absent{' '}
              {hovered.absent}
            </span>
          ) : (
            <span className="text-slate-400">Hover any bar to view daily breakdown</span>
          )}
        </div>
      </div>

      <div className="relative h-56 flex items-end gap-1.5 pt-5 pb-7 px-3 border border-slate-200/80 bg-gradient-to-b from-slate-50/60 to-white rounded-xl overflow-x-auto">
        {/* Subtle horizontal chart gridlines */}
        <div className="pointer-events-none absolute inset-x-3 top-5 bottom-7 flex flex-col justify-between">
          <div className="border-t border-dashed border-slate-200/80 w-full" />
          <div className="border-t border-dashed border-slate-200/80 w-full" />
          <div className="border-t border-dashed border-slate-200/80 w-full" />
          <div className="border-t border-slate-200 w-full" />
        </div>

        {data.map((point, idx) => {
          const presentH = (point.present / maxTotal) * 100;
          const leaveH = (point.leave / maxTotal) * 100;
          const absentH = (point.absent / maxTotal) * 100;
          const isActive = hoveredIdx === idx;

          return (
            <div
              key={point.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`relative z-10 flex-1 min-w-[24px] max-w-[44px] h-full flex flex-col justify-end items-center cursor-pointer rounded-lg transition-colors px-0.5 ${
                isActive ? 'bg-blue-50/90' : ''
              }`}
              title={`${point.date}: ${point.present} Present, ${point.leave} Leave, ${point.absent} Absent`}
            >
              <div className="w-full max-w-[26px] h-full flex flex-col justify-end gap-[2px]">
                {point.absent > 0 && (
                  <div
                    className="w-full bg-rose-500 rounded-t transition-opacity"
                    style={{ height: `${Math.max(5, absentH)}%` }}
                  />
                )}
                {point.leave > 0 && (
                  <div
                    className={`w-full bg-amber-400 transition-opacity ${
                      point.absent === 0 ? 'rounded-t' : ''
                    }`}
                    style={{ height: `${Math.max(5, leaveH)}%` }}
                  />
                )}
                {point.present > 0 && (
                  <div
                    className={`w-full bg-gradient-to-t from-blue-600 to-sky-500 rounded-b transition-opacity ${
                      point.absent === 0 && point.leave === 0 ? 'rounded-t' : ''
                    }`}
                    style={{ height: `${Math.max(5, presentH)}%` }}
                  />
                )}
              </div>
              <span
                className={`mt-2 text-[11px] tabular-nums select-none ${
                  isActive ? 'text-blue-700 font-bold' : 'text-slate-500'
                }`}
              >
                {point.date.slice(8)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DeptItem {
  department: string;
  headcount: number;
  totalSalary: number;
}

const DEPT_BAR_COLORS = [
  'from-blue-600 to-sky-500',
  'from-sky-600 to-cyan-500',
  'from-indigo-600 to-blue-500',
  'from-blue-500 to-sky-400',
  'from-cyan-600 to-sky-500',
];

export function DepartmentPayrollChart({
  data,
  currencySymbol,
}: {
  data: DeptItem[];
  currencySymbol: string;
}) {
  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
        Add employees to view department payroll distribution.
      </div>
    );
  }

  const maxSalary = Math.max(1, ...data.map((d) => d.totalSalary));
  const totalAll = Math.max(
    1,
    data.reduce((sum, d) => sum + d.totalSalary, 0)
  );

  return (
    <div className="space-y-4">
      {data.map((item, idx) => {
        const barPct = Math.round((item.totalSalary / maxSalary) * 100);
        const sharePct = Math.round((item.totalSalary / totalAll) * 100);
        const gradient = DEPT_BAR_COLORS[idx % DEPT_BAR_COLORS.length];

        return (
          <div key={item.department} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm gap-2">
              <span className="font-semibold text-slate-800 truncate">
                {item.department}{' '}
                <span className="text-slate-500 font-normal text-xs">
                  · {item.headcount} {item.headcount === 1 ? 'person' : 'people'}
                </span>
              </span>
              <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                {formatMoney(item.totalSalary, currencySymbol)}{' '}
                <span className="text-xs font-normal text-slate-400">({sharePct}%)</span>
              </span>
            </div>
            <div className="h-3.5 w-full bg-blue-50/90 rounded-full overflow-hidden border border-blue-100/80">
              <div
                className={`h-full bg-gradient-to-r ${gradient} rounded-full transition-all duration-200`}
                style={{ width: `${Math.max(5, barPct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface SalaryBarItem {
  name: string;
  base: number;
  final: number;
}

export function SalaryComparisonChart({
  data,
  currencySymbol,
}: {
  data: SalaryBarItem[];
  currencySymbol: string;
}) {
  if (data.length === 0) return null;

  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.base, d.final)));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 text-xs font-semibold text-slate-600 mb-2">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-slate-300 inline-block" />
          Monthly Base Salary
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-blue-600 inline-block" />
          Final Estimated Salary
        </span>
      </div>

      <div className="space-y-3.5">
        {data.map((row) => {
          const basePct = Math.round((row.base / maxVal) * 100);
          const finalPct = Math.round((row.final / maxVal) * 100);
          return (
            <div
              key={row.name}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-sm"
            >
              <div className="sm:col-span-3 font-semibold text-slate-800 truncate">
                {row.name}
              </div>
              <div className="sm:col-span-6 space-y-1.5">
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-300 rounded-full"
                    style={{ width: `${Math.max(2, basePct)}%` }}
                  />
                </div>
                <div className="h-2.5 bg-blue-50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-sky-500 rounded-full"
                    style={{ width: `${Math.max(2, finalPct)}%` }}
                  />
                </div>
              </div>
              <div className="sm:col-span-3 text-right tabular-nums text-xs text-slate-700">
                <span className="font-bold text-blue-900">
                  {formatMoney(row.final, currencySymbol)}
                </span>
                <span className="text-slate-400">
                  {' '}
                  / {formatMoney(row.base, currencySymbol)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
