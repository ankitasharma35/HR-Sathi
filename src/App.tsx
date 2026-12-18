import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  CalendarCheck,
  FileSpreadsheet,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { AttendanceView } from './components/AttendanceView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { EmployeesView } from './components/EmployeesView.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SalaryCalculatorView } from './components/SalaryCalculatorView.tsx';
import type { DashboardData, Employee, SalarySettings } from './types/hr.ts';
import { getCurrentMonth, getTodayDate } from './utils/format.ts';

type NavTab = 'dashboard' | 'employees' | 'attendance' | 'salary' | 'reports';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'employees', label: 'Employees', mobileLabel: 'Team', icon: Users },
  { id: 'attendance', label: 'Attendance', mobileLabel: 'Attend', icon: CalendarCheck },
  { id: 'salary', label: 'Salary Calculator', mobileLabel: 'Salary', icon: Calculator },
  { id: 'reports', label: 'Reports', mobileLabel: 'Reports', icon: FileSpreadsheet },
];

const TAB_DESCRIPTIONS: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Daily headcount, attendance snapshot, and monthly payroll overview',
  },
  employees: {
    title: 'Employees',
    subtitle: 'Add, edit, or remove team members and manage base monthly salaries',
  },
  attendance: {
    title: 'Attendance',
    subtitle: 'Select a date, mark Present, Absent, or Leave, and save records',
  },
  salary: {
    title: 'Salary Calculator',
    subtitle: 'Calculate estimated monthly pay with a clear, customizable formula',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Preview and download monthly attendance and salary sheets in Excel or CSV',
  },
};

function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center shadow-sm shadow-blue-600/20 shrink-0">
        <svg
          className="w-4 h-4 md:w-5 md:h-5 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 10h18" />
          <path d="M9 4v16" />
          <path d="m13.5 14.5 1.75 1.75 3.25-3.5" />
        </svg>
      </div>
      <span className="text-lg md:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
        Easy<span className="text-blue-600">HR</span>
      </span>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDate);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [salarySettings, setSalarySettings] = useState<SalarySettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchCoreData = useCallback(async () => {
    setLoading(true);
    try {
      const monthForDash = selectedDate.slice(0, 7);
      const [empRes, dashRes, setRes] = await Promise.all([
        fetch('/api/employees'),
        fetch(
          `/api/dashboard?date=${encodeURIComponent(selectedDate)}&month=${encodeURIComponent(
            monthForDash
          )}`
        ),
        fetch('/api/salary-settings'),
      ]);
      const [empJson, dashJson, setJson] = await Promise.all([
        empRes.json(),
        dashRes.json(),
        setRes.json(),
      ]);
      setEmployees(Array.isArray(empJson) ? empJson : []);
      setDashboardData(dashJson);
      setSalarySettings(setJson);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchCoreData();
  }, [fetchCoreData]);

  const currencySymbol = salarySettings?.currency_symbol ?? '$';
  const currentHeader = TAB_DESCRIPTIONS[activeTab];

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[256px] md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200/90 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200/80">
          <BrandLogo />
        </div>

        <nav className="flex-1 px-3.5 py-5 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800">Small Business HR</div>
          <div className="mt-0.5 text-slate-600">
            Works on desktop, Android phones, and offline via home-screen install.
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-[256px] flex flex-col min-w-0">
        {/* Top Bar (Compact 56px on mobile, 64px on desktop) */}
        <header className="h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden shrink-0">
              <BrandLogo />
            </div>
            <div className="hidden md:block min-w-0">
              <h1 className="text-lg font-bold text-slate-900 truncate">
                {currentHeader.title}
              </h1>
              <p className="text-xs text-slate-500 truncate">{currentHeader.subtitle}</p>
            </div>
            <span className="md:hidden text-xs font-semibold text-slate-400 truncate">
              · {currentHeader.title}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            {activeTab !== 'attendance' ? (
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="hidden sm:inline-flex min-h-[40px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mark Today&apos;s Attendance
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className="hidden sm:inline-flex min-h-[40px] px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Export Reports
              </button>
            )}
          </div>
        </header>

        {/* Viewport Container with bottom padding on mobile for thumb-zone tab bar */}
        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-[1340px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={dashboardData}
              loading={loading}
              currencySymbol={currencySymbol}
              selectedDate={selectedDate}
              onDateChange={(d) => {
                setSelectedDate(d);
                setSelectedMonth(d.slice(0, 7));
              }}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'employees' && (
            <EmployeesView
              employees={employees}
              currencySymbol={currencySymbol}
              onRefresh={fetchCoreData}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceView
              employees={employees}
              selectedDate={selectedDate}
              onDateChange={(d) => {
                setSelectedDate(d);
                setSelectedMonth(d.slice(0, 7));
              }}
              onSaved={fetchCoreData}
            />
          )}

          {activeTab === 'salary' && (
            <SalaryCalculatorView
              selectedMonth={selectedMonth}
              onMonthChange={setSelectedMonth}
              onSettingsUpdated={fetchCoreData}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
          )}
        </main>
      </div>

      {/* Android-Style Fixed Bottom Navigation Bar on Mobile */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16 px-1"
        aria-label="Mobile bottom navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors cursor-pointer ${
                isActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-blue-100/90 text-blue-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
