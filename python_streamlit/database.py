import sqlite3
from datetime import date, timedelta
from pathlib import Path
import pandas as pd

DB_PATH = Path(__file__).resolve().parent / "easyhr_streamlit.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_code TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            department TEXT NOT NULL,
            monthly_salary REAL NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id INTEGER NOT NULL,
            att_date TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Leave')),
            note TEXT DEFAULT '',
            UNIQUE(employee_id, att_date),
            FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS salary_settings (
            id INTEGER PRIMARY KEY CHECK(id = 1),
            working_days INTEGER NOT NULL DEFAULT 22,
            absent_rule TEXT NOT NULL DEFAULT 'daily_rate',
            absent_value REAL NOT NULL DEFAULT 100.0,
            leave_deduction_pct REAL NOT NULL DEFAULT 0.0
        )
        """
    )

    cur.execute("SELECT COUNT(*) FROM salary_settings")
    if cur.fetchone()[0] == 0:
        cur.execute(
            "INSERT INTO salary_settings (id, working_days, absent_rule, absent_value, leave_deduction_pct) VALUES (1, 22, 'daily_rate', 100.0, 0.0)"
        )

    cur.execute("SELECT COUNT(*) FROM employees")
    if cur.fetchone()[0] == 0:
        sample_employees = [
            ("EMP-101", "Maya Lin", "Operations", 4200.0),
            ("EMP-102", "David Brooks", "Sales", 3800.0),
            ("EMP-103", "Priya Nair", "Engineering", 5600.0),
            ("EMP-104", "Carlos Mendez", "Customer Support", 3200.0),
            ("EMP-105", "Hannah Kim", "Finance", 4600.0),
            ("EMP-106", "Liam O'Connor", "Operations", 3600.0),
            ("EMP-107", "Sofia Patel", "Sales", 4100.0),
            ("EMP-108", "Noah Turner", "Engineering", 5200.0),
        ]
        cur.executemany(
            "INSERT INTO employees (employee_code, name, department, monthly_salary) VALUES (?, ?, ?, ?)",
            sample_employees,
        )
        conn.commit()

        emp_rows = cur.execute("SELECT id FROM employees ORDER BY id").fetchall()
        today = date.today()
        start_of_month = today.replace(day=1)
        day_cursor = start_of_month
        patterns = ["Present", "Present", "Present", "Present", "Absent", "Leave"]

        idx = 0
        while day_cursor <= today:
            if day_cursor.weekday() < 5 or day_cursor == today:
                for emp_idx, (emp_id,) in enumerate(emp_rows):
                    if day_cursor == today:
                        status = "Absent" if emp_idx == 1 else ("Leave" if emp_idx == 4 else "Present")
                    else:
                        status = patterns[(idx + emp_idx) % len(patterns)]
                    cur.execute(
                        "INSERT OR IGNORE INTO attendance (employee_id, att_date, status, note) VALUES (?, ?, ?, ?)",
                        (emp_id, day_cursor.isoformat(), status, ""),
                    )
                idx += 1
            day_cursor += timedelta(days=1)

    conn.commit()
    conn.close()


def get_employees_df() -> pd.DataFrame:
    conn = get_connection()
    df = pd.read_sql_query(
        "SELECT id, employee_code, name, department, monthly_salary FROM employees ORDER BY employee_code",
        conn,
    )
    conn.close()
    return df


def add_employee(code: str, name: str, department: str, salary: float):
    conn = get_connection()
    conn.execute(
        "INSERT INTO employees (employee_code, name, department, monthly_salary) VALUES (?, ?, ?, ?)",
        (code.strip(), name.strip(), department.strip(), float(salary)),
    )
    conn.commit()
    conn.close()


def update_employee(emp_id: int, code: str, name: str, department: str, salary: float):
    conn = get_connection()
    conn.execute(
        "UPDATE employees SET employee_code = ?, name = ?, department = ?, monthly_salary = ? WHERE id = ?",
        (code.strip(), name.strip(), department.strip(), float(salary), int(emp_id)),
    )
    conn.commit()
    conn.close()


def delete_employee(emp_id: int):
    conn = get_connection()
    conn.execute("DELETE FROM employees WHERE id = ?", (int(emp_id),))
    conn.commit()
    conn.close()


def get_attendance_for_date(att_date: str) -> pd.DataFrame:
    conn = get_connection()
    df = pd.read_sql_query(
        """
        SELECT e.id AS employee_id, e.employee_code, e.name, e.department,
               COALESCE(a.status, 'Present') AS status,
               COALESCE(a.note, '') AS note,
               CASE WHEN a.id IS NULL THEN 0 ELSE 1 END AS is_saved
        FROM employees e
        LEFT JOIN attendance a ON a.employee_id = e.id AND a.att_date = ?
        ORDER BY e.employee_code
        """,
        conn,
        params=(att_date,),
    )
    conn.close()
    return df


def save_attendance(att_date: str, records: list[tuple[int, str, str]]):
    conn = get_connection()
    conn.executemany(
        """
        INSERT INTO attendance (employee_id, att_date, status, note)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(employee_id, att_date) DO UPDATE SET
            status = excluded.status,
            note = excluded.note
        """,
        [(emp_id, att_date, status, note) for emp_id, status, note in records],
    )
    conn.commit()
    conn.close()


def get_attendance_records_df(month_prefix: str) -> pd.DataFrame:
    conn = get_connection()
    df = pd.read_sql_query(
        """
        SELECT a.att_date AS date, e.employee_code, e.name, e.department, a.status, a.note
        FROM attendance a
        JOIN employees e ON e.id = a.employee_id
        WHERE a.att_date LIKE ?
        ORDER BY a.att_date DESC, e.employee_code ASC
        """,
        conn,
        params=(f"{month_prefix}%",),
    )
    conn.close()
    return df


def get_salary_settings() -> dict:
    conn = get_connection()
    row = conn.execute(
        "SELECT working_days, absent_rule, absent_value, leave_deduction_pct FROM salary_settings WHERE id = 1"
    ).fetchone()
    conn.close()
    return {
        "working_days": row[0],
        "absent_rule": row[1],
        "absent_value": row[2],
        "leave_deduction_pct": row[3],
    }


def save_salary_settings(working_days: int, absent_rule: str, absent_value: float, leave_deduction_pct: float):
    conn = get_connection()
    conn.execute(
        """
        UPDATE salary_settings
        SET working_days = ?, absent_rule = ?, absent_value = ?, leave_deduction_pct = ?
        WHERE id = 1
        """,
        (int(working_days), absent_rule, float(absent_value), float(leave_deduction_pct)),
    )
    conn.commit()
    conn.close()
