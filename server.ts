import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  calculateMonthlySalaries,
  createEmployee,
  deleteEmployee,
  getAttendanceForDate,
  getAttendanceRecords,
  getCurrentMonthString,
  getDashboardData,
  getSalarySettings,
  getTodayDateString,
  listEmployees,
  saveAttendanceBulk,
  updateEmployee,
  updateSalarySettings,
} from './src/server/db.ts';
import type { AttendanceStatus } from './src/types/hr.ts';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Dashboard summary
  app.get('/api/dashboard', (req, res) => {
    const date = typeof req.query.date === 'string' && req.query.date ? req.query.date : getTodayDateString();
    const month = typeof req.query.month === 'string' && req.query.month ? req.query.month : date.slice(0, 7);
    res.json(getDashboardData(date, month));
  });

  // Employees CRUD
  app.get('/api/employees', (_req, res) => {
    res.json(listEmployees());
  });

  app.post('/api/employees', (req, res) => {
    const { employee_code, name, department, monthly_salary } = req.body ?? {};
    if (!employee_code || !name || !department || monthly_salary === undefined || Number(monthly_salary) < 0) {
      res.status(400).json({ error: 'Please fill in Employee ID, Name, Department, and a valid Monthly Salary.' });
      return;
    }
    try {
      const created = createEmployee({
        employee_code: String(employee_code),
        name: String(name),
        department: String(department),
        monthly_salary: Number(monthly_salary),
      });
      res.status(201).json(created);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE')) {
        res.status(409).json({ error: `Employee ID "${employee_code}" already exists.` });
        return;
      }
      res.status(500).json({ error: 'Could not add employee.' });
    }
  });

  app.put('/api/employees/:id', (req, res) => {
    const id = Number(req.params.id);
    const { employee_code, name, department, monthly_salary } = req.body ?? {};
    if (!id || !employee_code || !name || !department || monthly_salary === undefined || Number(monthly_salary) < 0) {
      res.status(400).json({ error: 'Please fill in all employee details with a valid salary.' });
      return;
    }
    try {
      const updated = updateEmployee(id, {
        employee_code: String(employee_code),
        name: String(name),
        department: String(department),
        monthly_salary: Number(monthly_salary),
      });
      if (!updated) {
        res.status(404).json({ error: 'Employee not found.' });
        return;
      }
      res.json(updated);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('UNIQUE')) {
        res.status(409).json({ error: `Employee ID "${employee_code}" is already used by another employee.` });
        return;
      }
      res.status(500).json({ error: 'Could not update employee.' });
    }
  });

  app.delete('/api/employees/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid employee ID.' });
      return;
    }
    const deleted = deleteEmployee(id);
    if (!deleted) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Attendance
  app.get('/api/attendance', (req, res) => {
    const date = typeof req.query.date === 'string' && req.query.date ? req.query.date : getTodayDateString();
    res.json({ date, rows: getAttendanceForDate(date) });
  });

  app.post('/api/attendance/bulk', (req, res) => {
    const { date, records } = req.body ?? {};
    if (!date || !Array.isArray(records)) {
      res.status(400).json({ error: 'Date and attendance records are required.' });
      return;
    }
    const validStatuses = new Set<AttendanceStatus>(['Present', 'Absent', 'Leave']);
    const cleaned = records
      .filter((r) => r && Number(r.employee_id) && validStatuses.has(r.status))
      .map((r) => ({
        employee_id: Number(r.employee_id),
        status: r.status as AttendanceStatus,
        note: typeof r.note === 'string' ? r.note : '',
      }));

    saveAttendanceBulk(String(date), cleaned);
    res.json({ ok: true, saved: cleaned.length, date });
  });

  app.get('/api/attendance/records', (req, res) => {
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const employeeId = req.query.employeeId ? Number(req.query.employeeId) : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    res.json(getAttendanceRecords({ month, employeeId, status }));
  });

  // Salary settings & calculation
  app.get('/api/salary-settings', (_req, res) => {
    res.json(getSalarySettings());
  });

  app.put('/api/salary-settings', (req, res) => {
    const updated = updateSalarySettings(req.body ?? {});
    res.json(updated);
  });

  app.get('/api/salary-summary', (req, res) => {
    const month = typeof req.query.month === 'string' && req.query.month ? req.query.month : getCurrentMonthString();
    res.json(calculateMonthlySalaries(month));
  });

  // Explicitly serve public/ (manifest.webmanifest, sw.js, Android PWA icons) before SPA middleware
  const publicDir = path.resolve(process.cwd(), 'public');
  app.use(
    express.static(publicDir, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json');
        }
      },
    })
  );

  // Serve Vite in dev or dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EasyHR server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EasyHR server:', err);
  process.exit(1);
});
