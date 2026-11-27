import { useEffect, useState } from 'react';
import { ArrowRight, Calculator, CheckCircle2, Info, Save } from 'lucide-react';
import type { AbsentDeductionMode, EmployeeSalaryRow, SalarySettings } from '../types/hr.ts';
import { formatMoney, formatMonthLabel } from '../utils/format.ts';
import { EmployeeAvatar } from './EmployeeAvatar.tsx';
import { SalaryComparisonChart } from './SimpleCharts.tsx';

interface SalaryCalculatorViewProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  onSettingsUpdated: () => Promise<void>;
}

export function SalaryCalculatorView({
  selectedMonth,
  onMonthChange,
  onSettingsUpdated,
}: SalaryCalculatorViewProps) {
  const [settings, setSettings] = useState<SalarySettings>({
    id: 1,
    working_days_per_month: 22,
    absent_deduction_mode: 'daily_rate',
    absent_deduction_value: 100,
    leave_deduction_percent: 0,
    currency_symbol: '$',
  });
  const [rows, setRows] = useState<EmployeeSalaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  async function loadSalarySummary(month: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/salary-summary?month=${encodeURIComponent(month)}`);
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.rows)) setRows(data.rows);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSalarySummary(selectedMonth);
  }, [selectedMonth]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSavedBanner('');
    try {
      const res = await fetch('/api/salary-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        await loadSalarySummary(selectedMonth);
        await onSettingsUpdated();
        setSavedBanner('Salary calculation rules updated and applied.');
      }
    } finally {
      setSavingSettings(false);
    }
  }

  const totalBase = rows.reduce((s, r) => s + r.monthly_salary, 0);
  const totalDeductions = rows.reduce((s, r) => s + r.total_deductions, 0);
  const totalFinal = rows.reduce((s, r) => s + r.final_estimated_salary, 0);
  const totalAbsent = rows.reduce((s, r) => s + r.absent_days, 0);
  const totalLeave = rows.reduce((s, r) => s + r.leave_days, 0);
  const totalPresent = rows.reduce((s, r) => s + r.present_days, 0);

  function absentRuleText(): string {
    if (settings.absent_deduction_mode === 'fixed_amount') {
      return `Absent Days × ${settings.currency_symbol}${settings.absent_deduction_value}`;
    }
    if (settings.absent_deduction_mode === 'percentage_of_daily') {
      return `Absent Days × ${settings.absent_deduction_value}% Daily Rate`;
    }
    return 'Absent Days × Daily Rate';
  }

  return (
    <div className="space-y-6">
      {/* Month Bar */}
      <div className="bg-gradient-to-r from-blue-50 via-sky-50/70 to-white border border-blue-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Salary Calculator — {formatMonthLabel(selectedMonth)}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Automatically estimates monthly pay from saved attendance records
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 font-semibold bg-white px-3.5 py-2 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500">Month:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            className="text-sm bg-transparent text-slate-900 focus:outline-none"
          />
        </label>
      </div>

      {/* Configurable Illustrative Formula Panel */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                <Calculator className="w-4 h-4" />
              </span>
              How Salary Is Calculated (Customizable)
            </h3>
            <p className="text-sm text-slate-600">
              Adjust the numbers below to match your company&apos;s simple estimation rule.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="min-h-[42px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/15 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? 'Updating...' : 'Apply Formula'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Working Days per Month
            </label>
            <input
              type="number"
              min={1}
              max={31}
              value={settings.working_days_per_month}
              onChange={(e) =>
                setSettings({ ...settings, working_days_per_month: Number(e.target.value) || 22 })
              }
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-slate-500 mt-1">Usually 22 weekdays or 26 days</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Absent Day Deduction Rule
            </label>
            <select
              value={settings.absent_deduction_mode}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  absent_deduction_mode: e.target.value as AbsentDeductionMode,
                })
              }
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="daily_rate">100% of Daily Rate (Standard)</option>
              <option value="percentage_of_daily">Custom % of Daily Rate</option>
              <option value="fixed_amount">Fixed Amount per Absent Day</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">How each absent day is deducted</p>
          </div>

          {settings.absent_deduction_mode !== 'daily_rate' ? (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {settings.absent_deduction_mode === 'fixed_amount'
                  ? `Fixed Deduction (${settings.currency_symbol} / day)`
                  : 'Percentage of Daily Rate (%)'}
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={settings.absent_deduction_value}
                onChange={(e) =>
                  setSettings({ ...settings, absent_deduction_value: Number(e.target.value) || 0 })
                }
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">Applied per absent day</p>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Currency Symbol
              </label>
              <select
                value={settings.currency_symbol}
                onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="$">$ (USD)</option>
                <option value="₹">₹ (INR)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
              </select>
              <p className="text-xs text-slate-500 mt-1">Displayed across tables &amp; exports</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Leave Day Policy
            </label>
            <select
              value={String(settings.leave_deduction_percent)}
              onChange={(e) =>
                setSettings({ ...settings, leave_deduction_percent: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="0">Paid Leave (0% deduction)</option>
              <option value="50">Half-Pay Leave (50% deduction)</option>
              <option value="100">Unpaid Leave (100% deduction)</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">Whether approved leave affects salary</p>
          </div>
        </div>

        {/* Visual Step-by-Step Formula Strip */}
        <div className="bg-blue-50/80 border border-blue-200/80 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-blue-950">
            <span className="bg-white px-3 py-1.5 rounded-lg border border-blue-200">
              1. Daily Rate = Salary ÷ {settings.working_days_per_month} days
            </span>
            <ArrowRight className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="bg-white px-3 py-1.5 rounded-lg border border-blue-200">
              2. Deductions = ({absentRuleText()})
              {settings.leave_deduction_percent > 0
                ? ` + (${settings.leave_deduction_percent}% × Leave Days)`
                : ''}
            </span>
            <ArrowRight className="w-4 h-4 text-blue-500 shrink-0" />
            <span className="bg-blue-600 text-white px-3 py-1.5 rounded-lg">
              3. Final Pay = Monthly Salary − Deductions
            </span>
          </div>

          <div className="flex items-start gap-2 text-xs text-blue-900/90">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
            <span>
              Simple illustrative calculation for internal small-business estimates only. It does
              not calculate statutory taxes, overtime laws, or government payroll compliance.
            </span>
          </div>
        </div>

        {savedBanner && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}
      </form>

      {/* Excel-style Salary Calculation Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Estimated Salary Sheet ({formatMonthLabel(selectedMonth)})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Shows monthly base pay, absent/leave days, estimated deductions, and final estimated pay
            </p>
          </div>
          <div className="text-sm font-bold text-blue-800 tabular-nums bg-blue-50 px-3.5 py-1.5 rounded-xl border border-blue-200">
            Total Estimated Payout: {formatMoney(totalFinal, settings.currency_symbol)}
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Calculating salaries...</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Add employees to calculate monthly salaries.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80">ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Monthly Salary</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Present</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Leave</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Absent</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Est. Deductions</th>
                  <th className="py-3 px-4 text-right">Final Estimated Salary</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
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
                      {formatMoney(r.monthly_salary, settings.currency_symbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 border-r border-slate-100">
                      {r.present_days}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-600 border-r border-slate-100">
                      {r.leave_days}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600 font-semibold border-r border-slate-100">
                      {r.absent_days}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600 border-r border-slate-100 whitespace-nowrap">
                      -{formatMoney(r.total_deductions, settings.currency_symbol)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-blue-900 bg-blue-50/40 whitespace-nowrap">
                      {formatMoney(r.final_estimated_salary, settings.currency_symbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-blue-50/50 font-bold text-slate-900">
                  <td colSpan={3} className="py-3.5 px-4 text-right border-r border-slate-200">
                    Monthly Totals
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums border-r border-slate-200">
                    {formatMoney(totalBase, settings.currency_symbol)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums border-r border-slate-200">
                    {totalPresent}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums border-r border-slate-200">
                    {totalLeave}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums border-r border-slate-200">
                    {totalAbsent}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-600 border-r border-slate-200">
                    -{formatMoney(totalDeductions, settings.currency_symbol)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-900 bg-blue-100/70">
                    {formatMoney(totalFinal, settings.currency_symbol)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Visual Comparison Chart */}
      {rows.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-1">
            Base Salary vs. Final Estimated Salary
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Visual comparison showing how attendance deductions affect each employee&apos;s pay
          </p>
          <SalaryComparisonChart
            currencySymbol={settings.currency_symbol}
            data={rows.map((r) => ({
              name: r.name,
              base: r.monthly_salary,
              final: r.final_estimated_salary,
            }))}
          />
        </div>
      )}
    </div>
  );
}
