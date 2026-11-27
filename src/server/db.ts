import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import type {
  AttendanceRecord,
  AttendanceStatus,
  DashboardData,
  Employee,
  EmployeeSalaryRow,
  SalarySettings,
} from '../types/hr.ts';

const DB_PATH = path.resolve(process.cwd(), 'easyhr.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    department TEXT NOT NULL,
    monthly_salary REAL NOT NULL CHECK(monthly_salary >= 0),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Leave')),
    note TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    UNIQUE(employee_id, date),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS salary_settings (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    working_days_per_month INTEGER NOT NULL DEFAULT 22,
    absent_deduction_mode TEXT NOT NULL DEFAULT 'daily_rate',
    absent_deduction_value REAL NOT NULL DEFAULT 100,
    leave_deduction_percent REAL NOT NULL DEFAULT 0,
    currency_symbol TEXT NOT NULL DEFAULT '$'
  );
`);

function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function getCurrentMonthString(): string {
  return getTodayDateString().slice(0, 7);
}

function seedInitialData(): void {
  const settingsCount = db.prepare('SELECT COUNT(*) AS cnt FROM salary_settings').get() as { cnt: number };
  if (settingsCount.cnt === 0) {
    db.prepare(`
      INSERT INTO salary_settings (id, working_days_per_month, absent_deduction_mode, absent_deduction_value, leave_deduction_percent, currency_symbol)
      VALUES (1, 22, 'daily_rate', 100, 0, '$')
    `).run();
  }

  const empCount = db.prepare('SELECT COUNT(*) AS cnt FROM employees').get() as { cnt: number };
  if (empCount.cnt > 0) {
    return;
  }

  const nowIso = new Date().toISOString();
  const sampleEmployees = [
    { code: 'EMP-101', name: 'Maya Lin', department: 'Operations', salary: 4200 },
    { code: 'EMP-102', name: 'David Brooks', department: 'Sales', salary: 3800 },
    { code: 'EMP-103', name: 'Priya Nair', department: 'Engineering', salary: 5600 },
    { code: 'EMP-104', name: 'Carlos Mendez', department: 'Customer Support', salary: 3200 },
    { code: 'EMP-105', name: 'Hannah Kim', department: 'Finance', salary: 4600 },
    { code: 'EMP-106', name: "Liam O'Connor", department: 'Operations', salary: 3600 },
    { code: 'EMP-107', name: 'Sofia Patel', department: 'Sales', salary: 4100 },
    { code: 'EMP-108', name: 'Noah Turner', department: 'Engineering', salary: 5200 },
  ];

  const insertEmp = db.prepare(`
    INSERT INTO employees (employee_code, name, department, monthly_salary, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertedIds: number[] = [];
  for (const emp of sampleEmployees) {
    const res = insertEmp.run(emp.code, emp.name, emp.department, emp.salary, nowIso);
    insertedIds.push(Number(res.lastInsertRowid));
  }

  // Seed realistic attendance for the current month up to today
  const today = new Date();
  const year = today.getFullYear();
  const monthIdx = today.getMonth();
  const todayDateNum = today.getDate();

  const insertAtt = db.prepare(`
    INSERT OR IGNORE INTO attendance (employee_id, date, status, note, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const workDates: string[] = [];
  for (let d = 1; d <= todayDateNum; d++) {
    const dt = new Date(year, monthIdx, d);
    const dayOfWeek = dt.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workDates.push(formatLocalDate(dt));
    }
  }
  // Ensure today always has data even if today falls on a weekend
  const todayStr = formatLocalDate(today);
  if (!workDates.includes(todayStr)) {
    workDates.push(todayStr);
  }

  const patterns: Record<number, AttendanceStatus[]> = {
    0: ['Present', 'Present', 'Present', 'Present', 'Present'],
    1: ['Present', 'Absent', 'Present', 'Present', 'Present'],
    2: ['Present', 'Present', 'Leave', 'Present', 'Present'],
    3: ['Present', 'Present', 'Present', 'Absent', 'Present'],
    4: ['Present', 'Present', 'Present', 'Present', 'Leave'],
    5: ['Absent', 'Present', 'Present', 'Present', 'Present'],
    6: ['Present', 'Present', 'Present', 'Present', 'Present'],
    7: ['Present', 'Leave', 'Present', 'Present', 'Absent'],
  };

  workDates.forEach((dateStr, dateIdx) => {
    const isToday = dateStr === todayStr;
    insertedIds.forEach((empId, empIdx) => {
      let status: AttendanceStatus;
      let note = '';
      if (isToday) {
        if (empIdx === 1) {
          status = 'Absent';
          note = 'Unscheduled absence';
        } else if (empIdx === 4) {
          status = 'Leave';
          note = 'Approved personal leave';
        } else {
          status = 'Present';
        }
      } else {
        const pattern = patterns[empIdx] ?? ['Present'];
        status = pattern[(dateIdx + empIdx) % pattern.length];
        if (status === 'Leave') note = 'Planned leave';
        if (status === 'Absent') note = 'Absent';
      }
      insertAtt.run(empId, dateStr, status, note, nowIso);
    });
  });
}

seedInitialData();

export function listEmployees(): Employee[] {
  return db
    .prepare('SELECT id, employee_code, name, department, monthly_salary, created_at FROM employees ORDER BY employee_code ASC, id ASC')
    .all() as unknown as Employee[];
}

export function createEmployee(input: {
  employee_code: string;
  name: string;
  department: string;
  monthly_salary: number;
}): Employee {
  const nowIso = new Date().toISOString();
  const res = db
    .prepare(
      'INSERT INTO employees (employee_code, name, department, monthly_salary, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(input.employee_code.trim(), input.name.trim(), input.department.trim(), Number(input.monthly_salary), nowIso);

  return db
    .prepare('SELECT id, employee_code, name, department, monthly_salary, created_at FROM employees WHERE id = ?')
    .get(Number(res.lastInsertRowid)) as unknown as Employee;
}

export function updateEmployee(
  id: number,
  input: {
    employee_code: string;
    name: string;
    department: string;
    monthly_salary: number;
  }
): Employee | null {
  const existing = db.prepare('SELECT id FROM employees WHERE id = ?').get(id);
  if (!existing) return null;

  db.prepare(
    'UPDATE employees SET employee_code = ?, name = ?, department = ?, monthly_salary = ? WHERE id = ?'
  ).run(input.employee_code.trim(), input.name.trim(), input.department.trim(), Number(input.monthly_salary), id);

  return db
    .prepare('SELECT id, employee_code, name, department, monthly_salary, created_at FROM employees WHERE id = ?')
    .get(id) as unknown as Employee;
}

export function deleteEmployee(id: number): boolean {
  const res = db.prepare('DELETE FROM employees WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function getAttendanceForDate(date: string) {
  const employees = listEmployees();
  const records = db
    .prepare('SELECT id, employee_id, date, status, note, updated_at FROM attendance WHERE date = ?')
    .all(date) as unknown as AttendanceRecord[];

  const byEmp = new Map<number, AttendanceRecord>();
  for (const r of records) {
    byEmp.set(r.employee_id, r);
  }

  return employees.map((emp) => {
    const rec = byEmp.get(emp.id);
    return {
      employee_id: emp.id,
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department,
      date,
      status: (rec?.status ?? 'Unmarked') as AttendanceStatus | 'Unmarked',
      note: rec?.note ?? '',
      updated_at: rec?.updated_at ?? null,
    };
  });
}

export function saveAttendanceBulk(
  date: string,
  records: Array<{ employee_id: number; status: AttendanceStatus; note?: string }>
): void {
  const nowIso = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO attendance (employee_id, date, status, note, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(employee_id, date) DO UPDATE SET
      status = excluded.status,
      note = excluded.note,
      updated_at = excluded.updated_at
  `);

  db.exec('BEGIN');
  try {
    for (const r of records) {
      upsert.run(r.employee_id, date, r.status, (r.note ?? '').trim(), nowIso);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getAttendanceRecords(filters: {
  month?: string;
  employeeId?: number;
  status?: string;
}): AttendanceRecord[] {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (filters.month) {
    clauses.push('a.date LIKE ?');
    params.push(`${filters.month}%`);
  }
  if (filters.employeeId) {
    clauses.push('a.employee_id = ?');
    params.push(filters.employeeId);
  }
  if (filters.status && filters.status !== 'All') {
    clauses.push('a.status = ?');
    params.push(filters.status);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`
      SELECT
        a.id,
        a.employee_id,
        e.employee_code,
        e.name AS employee_name,
        e.department,
        a.date,
        a.status,
        a.note,
        a.updated_at
      FROM attendance a
      INNER JOIN employees e ON e.id = a.employee_id
      ${whereSql}
      ORDER BY a.date DESC, e.employee_code ASC
    `)
    .all(...params) as unknown as AttendanceRecord[];
}

export function getSalarySettings(): SalarySettings {
  return db
    .prepare(
      'SELECT id, working_days_per_month, absent_deduction_mode, absent_deduction_value, leave_deduction_percent, currency_symbol FROM salary_settings WHERE id = 1'
    )
    .get() as unknown as SalarySettings;
}

export function updateSalarySettings(input: Partial<SalarySettings>): SalarySettings {
  const current = getSalarySettings();
  const next = {
    working_days_per_month: Math.max(1, Math.min(31, Math.round(Number(input.working_days_per_month ?? current.working_days_per_month)))),
    absent_deduction_mode: input.absent_deduction_mode ?? current.absent_deduction_mode,
    absent_deduction_value: Math.max(0, Number(input.absent_deduction_value ?? current.absent_deduction_value)),
    leave_deduction_percent: Math.max(0, Math.min(100, Number(input.leave_deduction_percent ?? current.leave_deduction_percent))),
    currency_symbol: (input.currency_symbol ?? current.currency_symbol).trim() || '$',
  };

  db.prepare(`
    UPDATE salary_settings
    SET working_days_per_month = ?,
        absent_deduction_mode = ?,
        absent_deduction_value = ?,
        leave_deduction_percent = ?,
        currency_symbol = ?
    WHERE id = 1
  `).run(
    next.working_days_per_month,
    next.absent_deduction_mode,
    next.absent_deduction_value,
    next.leave_deduction_percent,
    next.currency_symbol
  );

  return getSalarySettings();
}

export function calculateMonthlySalaries(month: string): {
  month: string;
  settings: SalarySettings;
  rows: EmployeeSalaryRow[];
} {
  const settings = getSalarySettings();
  const employees = listEmployees();

  const counts = db
    .prepare(`
      SELECT
        employee_id,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present_days,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent_days,
        SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) AS leave_days,
        COUNT(*) AS recorded_days
      FROM attendance
      WHERE date LIKE ?
      GROUP BY employee_id
    `)
    .all(`${month}%`) as unknown as Array<{
    employee_id: number;
    present_days: number;
    absent_days: number;
    leave_days: number;
    recorded_days: number;
  }>;

  const countMap = new Map(counts.map((c) => [c.employee_id, c]));

  const rows: EmployeeSalaryRow[] = employees.map((emp) => {
    const c = countMap.get(emp.id);
    const present_days = Number(c?.present_days ?? 0);
    const absent_days = Number(c?.absent_days ?? 0);
    const leave_days = Number(c?.leave_days ?? 0);
    const recorded_days = Number(c?.recorded_days ?? 0);

    const daily_rate = emp.monthly_salary / Math.max(1, settings.working_days_per_month);

    let perAbsentDeduction = daily_rate;
    if (settings.absent_deduction_mode === 'fixed_amount') {
      perAbsentDeduction = settings.absent_deduction_value;
    } else if (settings.absent_deduction_mode === 'percentage_of_daily') {
      perAbsentDeduction = daily_rate * (settings.absent_deduction_value / 100);
    }

    const absent_deduction = Math.round(absent_days * perAbsentDeduction * 100) / 100;
    const leave_deduction =
      Math.round(leave_days * daily_rate * (settings.leave_deduction_percent / 100) * 100) / 100;
    const total_deductions = Math.min(
      emp.monthly_salary,
      Math.round((absent_deduction + leave_deduction) * 100) / 100
    );
    const final_estimated_salary = Math.max(
      0,
      Math.round((emp.monthly_salary - total_deductions) * 100) / 100
    );

    return {
      employee_id: emp.id,
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department,
      monthly_salary: emp.monthly_salary,
      present_days,
      absent_days,
      leave_days,
      recorded_days,
      daily_rate: Math.round(daily_rate * 100) / 100,
      absent_deduction,
      leave_deduction,
      total_deductions,
      final_estimated_salary,
    };
  });

  return { month, settings, rows };
}

export function getDashboardData(date: string, month: string): DashboardData {
  const employees = listEmployees();
  const todayRows = getAttendanceForDate(date);
  const salaryData = calculateMonthlySalaries(month);

  let presentToday = 0;
  let absentToday = 0;
  let leaveToday = 0;
  let unmarkedToday = 0;

  for (const r of todayRows) {
    if (r.status === 'Present') presentToday++;
    else if (r.status === 'Absent') absentToday++;
    else if (r.status === 'Leave') leaveToday++;
    else unmarkedToday++;
  }

  const baseMonthlyPayroll = salaryData.rows.reduce((sum, r) => sum + r.monthly_salary, 0);
  const totalMonthlyDeductions = salaryData.rows.reduce((sum, r) => sum + r.total_deductions, 0);
  const estimatedMonthlyPayroll = salaryData.rows.reduce((sum, r) => sum + r.final_estimated_salary, 0);

  const trendRows = db
    .prepare(`
      SELECT
        date,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) AS leave
      FROM attendance
      WHERE date LIKE ?
      GROUP BY date
      ORDER BY date ASC
    `)
    .all(`${month}%`) as unknown as Array<{
    date: string;
    present: number;
    absent: number;
    leave: number;
  }>;

  const dailyTrend = trendRows.map((row) => ({
    date: row.date,
    label: row.date.slice(5),
    present: Number(row.present),
    absent: Number(row.absent),
    leave: Number(row.leave),
  }));

  const deptMap = new Map<string, { headcount: number; totalSalary: number }>();
  for (const emp of employees) {
    const prev = deptMap.get(emp.department) ?? { headcount: 0, totalSalary: 0 };
    deptMap.set(emp.department, {
      headcount: prev.headcount + 1,
      totalSalary: prev.totalSalary + emp.monthly_salary,
    });
  }

  const departmentBreakdown = Array.from(deptMap.entries())
    .map(([department, info]) => ({
      department,
      headcount: info.headcount,
      totalSalary: Math.round(info.totalSalary * 100) / 100,
    }))
    .sort((a, b) => b.totalSalary - a.totalSalary);

  const todaySnapshot = employees.map((emp) => {
    const match = todayRows.find((t) => t.employee_id === emp.id);
    return {
      employee_id: emp.id,
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department,
      monthly_salary: emp.monthly_salary,
      status: (match?.status ?? 'Unmarked') as AttendanceStatus | 'Unmarked',
      note: match?.note ?? '',
    };
  });

  return {
    date,
    month,
    totalEmployees: employees.length,
    presentToday,
    absentToday,
    leaveToday,
    unmarkedToday,
    estimatedMonthlyPayroll: Math.round(estimatedMonthlyPayroll * 100) / 100,
    baseMonthlyPayroll: Math.round(baseMonthlyPayroll * 100) / 100,
    totalMonthlyDeductions: Math.round(totalMonthlyDeductions * 100) / 100,
    dailyTrend,
    departmentBreakdown,
    todaySnapshot,
  };
}
