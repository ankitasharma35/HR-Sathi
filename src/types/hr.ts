export type AttendanceStatus = 'Present' | 'Absent' | 'Leave';

export type AbsentDeductionMode = 'daily_rate' | 'fixed_amount' | 'percentage_of_daily';

export interface Employee {
  id: number;
  employee_code: string;
  name: string;
  department: string;
  monthly_salary: number;
  created_at: string;
}

export interface AttendanceRecord {
  id?: number;
  employee_id: number;
  employee_code?: string;
  employee_name?: string;
  department?: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
  updated_at?: string;
}

export interface SalarySettings {
  id: number;
  working_days_per_month: number;
  absent_deduction_mode: AbsentDeductionMode;
  absent_deduction_value: number;
  leave_deduction_percent: number;
  currency_symbol: string;
}

export interface EmployeeSalaryRow {
  employee_id: number;
  employee_code: string;
  name: string;
  department: string;
  monthly_salary: number;
  present_days: number;
  absent_days: number;
  leave_days: number;
  recorded_days: number;
  daily_rate: number;
  absent_deduction: number;
  leave_deduction: number;
  total_deductions: number;
  final_estimated_salary: number;
}

export interface DashboardData {
  date: string;
  month: string;
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  leaveToday: number;
  unmarkedToday: number;
  estimatedMonthlyPayroll: number;
  baseMonthlyPayroll: number;
  totalMonthlyDeductions: number;
  dailyTrend: Array<{
    date: string;
    label: string;
    present: number;
    absent: number;
    leave: number;
  }>;
  departmentBreakdown: Array<{
    department: string;
    headcount: number;
    totalSalary: number;
  }>;
  todaySnapshot: Array<{
    employee_id: number;
    employee_code: string;
    name: string;
    department: string;
    monthly_salary: number;
    status: AttendanceStatus | 'Unmarked';
    note: string;
  }>;
}
