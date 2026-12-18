package com.easyhr.app.data

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.time.DayOfWeek
import java.time.LocalDate
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

enum class AttendanceStatus(val label: String) {
    Present("Present"),
    Absent("Absent"),
    Leave("Leave"),
}

enum class AbsentDeductionMode(val key: String, val label: String) {
    DAILY_RATE("daily_rate", "100% of Daily Rate"),
    PERCENTAGE("percentage_of_daily", "Custom % of Daily Rate"),
    FIXED_AMOUNT("fixed_amount", "Fixed Amount per Absent Day"),
}

data class Employee(
    val id: Long = 0,
    val employeeCode: String,
    val name: String,
    val department: String,
    val monthlySalary: Double,
)

data class DailyAttendanceItem(
    val employeeId: Long,
    val employeeCode: String,
    val name: String,
    val department: String,
    val status: AttendanceStatus,
    val isMarked: Boolean,
    val note: String,
)

data class AttendanceRecord(
    val date: String,
    val employeeCode: String,
    val employeeName: String,
    val department: String,
    val status: AttendanceStatus,
    val note: String,
)

data class SalarySettings(
    val workingDaysPerMonth: Int = 22,
    val absentMode: AbsentDeductionMode = AbsentDeductionMode.DAILY_RATE,
    val absentValue: Double = 100.0,
    val leaveDeductionPercent: Double = 0.0,
    val currencySymbol: String = "$",
)

data class EmployeeSalarySummary(
    val employeeId: Long,
    val employeeCode: String,
    val name: String,
    val department: String,
    val monthlySalary: Double,
    val presentDays: Int,
    val absentDays: Int,
    val leaveDays: Int,
    val totalDeductions: Double,
    val finalEstimatedSalary: Double,
)

class EasyHrDatabase(context: Context) : SQLiteOpenHelper(context, "easyhr.db", null, 1) {

    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.setForeignKeyConstraintsEnabled(true)
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                department TEXT NOT NULL,
                monthly_salary REAL NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE attendance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL,
                att_date TEXT NOT NULL,
                status TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                UNIQUE(employee_id, att_date),
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE salary_settings (
                id INTEGER PRIMARY KEY CHECK(id = 1),
                working_days INTEGER NOT NULL DEFAULT 22,
                absent_mode TEXT NOT NULL DEFAULT 'daily_rate',
                absent_value REAL NOT NULL DEFAULT 100.0,
                leave_deduction_pct REAL NOT NULL DEFAULT 0.0,
                currency_symbol TEXT NOT NULL DEFAULT '$'
            )
            """.trimIndent()
        )
        seedSampleData(db)
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    private fun seedSampleData(db: SQLiteDatabase) {
        db.execSQL(
            "INSERT INTO salary_settings (id, working_days, absent_mode, absent_value, leave_deduction_pct, currency_symbol) VALUES (1, 22, 'daily_rate', 100.0, 0.0, '$')"
        )
        val samples = listOf(
            Employee(employeeCode = "EMP-101", name = "Maya Lin", department = "Operations", monthlySalary = 4200.0),
            Employee(employeeCode = "EMP-102", name = "David Brooks", department = "Sales", monthlySalary = 3800.0),
            Employee(employeeCode = "EMP-103", name = "Priya Nair", department = "Engineering", monthlySalary = 5600.0),
            Employee(employeeCode = "EMP-104", name = "Carlos Mendez", department = "Customer Support", monthlySalary = 3200.0),
            Employee(employeeCode = "EMP-105", name = "Hannah Kim", department = "Finance", monthlySalary = 4600.0),
            Employee(employeeCode = "EMP-106", name = "Liam O'Connor", department = "Operations", monthlySalary = 3600.0),
            Employee(employeeCode = "EMP-107", name = "Sofia Patel", department = "Sales", monthlySalary = 4100.0),
            Employee(employeeCode = "EMP-108", name = "Noah Turner", department = "Engineering", monthlySalary = 5200.0),
        )
        val ids = mutableListOf<Long>()
        for (emp in samples) {
            val cv = ContentValues().apply {
                put("employee_code", emp.employeeCode)
                put("name", emp.name)
                put("department", emp.department)
                put("monthly_salary", emp.monthlySalary)
            }
            ids.add(db.insert("employees", null, cv))
        }

        val today = LocalDate.now()
        var cursor = today.withDayOfMonth(1)
        val pattern = listOf(AttendanceStatus.Present, AttendanceStatus.Present, AttendanceStatus.Present, AttendanceStatus.Absent, AttendanceStatus.Leave)
        var dayIdx = 0
        while (!cursor.isAfter(today)) {
            val isWeekend = cursor.dayOfWeek == DayOfWeek.SATURDAY || cursor.dayOfWeek == DayOfWeek.SUNDAY
            if (!isWeekend || cursor == today) {
                ids.forEachIndexed { empIdx, empId ->
                    val status = if (cursor == today) {
                        when (empIdx) {
                            1 -> AttendanceStatus.Absent
                            4 -> AttendanceStatus.Leave
                            else -> AttendanceStatus.Present
                        }
                    } else {
                        pattern[(dayIdx + empIdx) % pattern.size]
                    }
                    val cv = ContentValues().apply {
                        put("employee_id", empId)
                        put("att_date", cursor.toString())
                        put("status", status.name)
                        put("note", if (status == AttendanceStatus.Leave) "Planned leave" else "")
                    }
                    db.insertWithOnConflict("attendance", null, cv, SQLiteDatabase.CONFLICT_IGNORE)
                }
                dayIdx++
            }
            cursor = cursor.plusDays(1)
        }
    }

    fun listEmployees(): List<Employee> {
        val list = mutableListOf<Employee>()
        readableDatabase.rawQuery(
            "SELECT id, employee_code, name, department, monthly_salary FROM employees ORDER BY employee_code ASC",
            null
        ).use { c ->
            while (c.moveToNext()) {
                list.add(
                    Employee(
                        id = c.getLong(0),
                        employeeCode = c.getString(1),
                        name = c.getString(2),
                        department = c.getString(3),
                        monthlySalary = c.getDouble(4),
                    )
                )
            }
        }
        return list
    }

    fun upsertEmployee(employee: Employee) {
        val cv = ContentValues().apply {
            put("employee_code", employee.employeeCode.trim())
            put("name", employee.name.trim())
            put("department", employee.department.trim())
            put("monthly_salary", employee.monthlySalary)
        }
        if (employee.id == 0L) {
            writableDatabase.insertOrThrow("employees", null, cv)
        } else {
            writableDatabase.update("employees", cv, "id = ?", arrayOf(employee.id.toString()))
        }
    }

    fun deleteEmployee(employeeId: Long) {
        writableDatabase.delete("employees", "id = ?", arrayOf(employeeId.toString()))
    }

    fun getAttendanceForDate(date: String): List<DailyAttendanceItem> {
        val list = mutableListOf<DailyAttendanceItem>()
        readableDatabase.rawQuery(
            """
            SELECT e.id, e.employee_code, e.name, e.department,
                   COALESCE(a.status, 'Present'),
                   CASE WHEN a.id IS NULL THEN 0 ELSE 1 END,
                   COALESCE(a.note, '')
            FROM employees e
            LEFT JOIN attendance a ON a.employee_id = e.id AND a.att_date = ?
            ORDER BY e.employee_code ASC
            """.trimIndent(),
            arrayOf(date)
        ).use { c ->
            while (c.moveToNext()) {
                val status = runCatching { AttendanceStatus.valueOf(c.getString(4)) }.getOrDefault(AttendanceStatus.Present)
                list.add(
                    DailyAttendanceItem(
                        employeeId = c.getLong(0),
                        employeeCode = c.getString(1),
                        name = c.getString(2),
                        department = c.getString(3),
                        status = status,
                        isMarked = c.getInt(5) == 1,
                        note = c.getString(6),
                    )
                )
            }
        }
        return list
    }

    fun saveAttendanceBulk(date: String, items: List<DailyAttendanceItem>) {
        val db = writableDatabase
        db.beginTransaction()
        try {
            for (item in items) {
                val cv = ContentValues().apply {
                    put("employee_id", item.employeeId)
                    put("att_date", date)
                    put("status", item.status.name)
                    put("note", item.note.trim())
                }
                db.insertWithOnConflict("attendance", null, cv, SQLiteDatabase.CONFLICT_REPLACE)
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun getAttendanceHistory(monthPrefix: String): List<AttendanceRecord> {
        val list = mutableListOf<AttendanceRecord>()
        readableDatabase.rawQuery(
            """
            SELECT a.att_date, e.employee_code, e.name, e.department, a.status, a.note
            FROM attendance a
            JOIN employees e ON e.id = a.employee_id
            WHERE a.att_date LIKE ?
            ORDER BY a.att_date DESC, e.employee_code ASC
            """.trimIndent(),
            arrayOf("$monthPrefix%")
        ).use { c ->
            while (c.moveToNext()) {
                val status = runCatching { AttendanceStatus.valueOf(c.getString(4)) }.getOrDefault(AttendanceStatus.Present)
                list.add(
                    AttendanceRecord(
                        date = c.getString(0),
                        employeeCode = c.getString(1),
                        employeeName = c.getString(2),
                        department = c.getString(3),
                        status = status,
                        note = c.getString(5),
                    )
                )
            }
        }
        return list
    }

    fun getSalarySettings(): SalarySettings {
        readableDatabase.rawQuery(
            "SELECT working_days, absent_mode, absent_value, leave_deduction_pct, currency_symbol FROM salary_settings WHERE id = 1",
            null
        ).use { c ->
            if (c.moveToFirst()) {
                val modeKey = c.getString(1)
                val mode = AbsentDeductionMode.entries.find { it.key == modeKey } ?: AbsentDeductionMode.DAILY_RATE
                return SalarySettings(
                    workingDaysPerMonth = c.getInt(0),
                    absentMode = mode,
                    absentValue = c.getDouble(2),
                    leaveDeductionPercent = c.getDouble(3),
                    currencySymbol = c.getString(4),
                )
            }
        }
        return SalarySettings()
    }

    fun saveSalarySettings(settings: SalarySettings) {
        val cv = ContentValues().apply {
            put("working_days", settings.workingDaysPerMonth.coerceIn(1, 31))
            put("absent_mode", settings.absentMode.key)
            put("absent_value", max(0.0, settings.absentValue))
            put("leave_deduction_pct", settings.leaveDeductionPercent.coerceIn(0.0, 100.0))
            put("currency_symbol", settings.currencySymbol.ifBlank { "$" })
        }
        writableDatabase.update("salary_settings", cv, "id = 1", null)
    }

    fun calculateMonthlySalaries(monthPrefix: String): List<EmployeeSalarySummary> {
        val employees = listEmployees()
        val settings = getSalarySettings()
        val countsMap = mutableMapOf<Long, Triple<Int, Int, Int>>()

        readableDatabase.rawQuery(
            """
            SELECT employee_id,
                   SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END),
                   SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END)
            FROM attendance
            WHERE att_date LIKE ?
            GROUP BY employee_id
            """.trimIndent(),
            arrayOf("$monthPrefix%")
        ).use { c ->
            while (c.moveToNext()) {
                countsMap[c.getLong(0)] = Triple(c.getInt(1), c.getInt(2), c.getInt(3))
            }
        }

        return employees.map { emp ->
            val (present, absent, leave) = countsMap[emp.id] ?: Triple(0, 0, 0)
            val dailyRate = emp.monthlySalary / max(1, settings.workingDaysPerMonth)
            val perAbsent = when (settings.absentMode) {
                AbsentDeductionMode.DAILY_RATE -> dailyRate
                AbsentDeductionMode.PERCENTAGE -> dailyRate * (settings.absentValue / 100.0)
                AbsentDeductionMode.FIXED_AMOUNT -> settings.absentValue
            }
            val absentDed = absent * perAbsent
            val leaveDed = leave * dailyRate * (settings.leaveDeductionPercent / 100.0)
            val totalDed = min(emp.monthlySalary, ((absentDed + leaveDed) * 100.0).roundToInt() / 100.0)
            val finalSalary = max(0.0, ((emp.monthlySalary - totalDed) * 100.0).roundToInt() / 100.0)

            EmployeeSalarySummary(
                employeeId = emp.id,
                employeeCode = emp.employeeCode,
                name = emp.name,
                department = emp.department,
                monthlySalary = emp.monthlySalary,
                presentDays = present,
                absentDays = absent,
                leaveDays = leave,
                totalDeductions = totalDed,
                finalEstimatedSalary = finalSalary,
            )
        }
    }
}
