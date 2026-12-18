package com.easyhr.app.ui

import android.app.Application
import android.content.Context
import android.content.Intent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import com.easyhr.app.data.AttendanceRecord
import com.easyhr.app.data.AttendanceStatus
import com.easyhr.app.data.DailyAttendanceItem
import com.easyhr.app.data.EasyHrDatabase
import com.easyhr.app.data.Employee
import com.easyhr.app.data.EmployeeSalarySummary
import com.easyhr.app.data.SalarySettings
import java.io.File
import java.time.LocalDate

enum class EasyHrTab(val label: String) {
    Dashboard("Home"),
    Employees("Team"),
    Attendance("Attend"),
    Salary("Salary"),
    Reports("Reports"),
}

class EasyHrViewModel(application: Application) : AndroidViewModel(application) {
    private val db = EasyHrDatabase(application)

    var selectedTab by mutableStateOf(EasyHrTab.Dashboard)
        private set

    var selectedDate by mutableStateOf(LocalDate.now().toString())
        private set

    var selectedMonth by mutableStateOf(LocalDate.now().toString().substring(0, 7))
        private set

    var employees by mutableStateOf<List<Employee>>(emptyList())
        private set

    var dailyDrafts by mutableStateOf<List<DailyAttendanceItem>>(emptyList())
        private set

    var attendanceHistory by mutableStateOf<List<AttendanceRecord>>(emptyList())
        private set

    var salarySettings by mutableStateOf(SalarySettings())
        private set

    var salarySummaries by mutableStateOf<List<EmployeeSalarySummary>>(emptyList())
        private set

    var statusBanner by mutableStateOf<String?>(null)
        private set

    init {
        refreshAll()
    }

    fun selectTab(tab: EasyHrTab) {
        statusBanner = null
        selectedTab = tab
    }

    fun updateDate(newDate: String) {
        selectedDate = newDate
        selectedMonth = newDate.take(7)
        refreshAll()
    }

    fun shiftDay(delta: Long) {
        val next = LocalDate.parse(selectedDate).plusDays(delta).toString()
        updateDate(next)
    }

    fun updateMonth(newMonth: String) {
        selectedMonth = newMonth
        refreshAll()
    }

    fun clearBanner() {
        statusBanner = null
    }

    fun refreshAll() {
        employees = db.listEmployees()
        dailyDrafts = db.getAttendanceForDate(selectedDate)
        attendanceHistory = db.getAttendanceHistory(selectedMonth)
        salarySettings = db.getSalarySettings()
        salarySummaries = db.calculateMonthlySalaries(selectedMonth)
    }

    fun saveEmployee(employee: Employee) {
        db.upsertEmployee(employee)
        refreshAll()
        statusBanner = "Saved ${employee.name}"
    }

    fun deleteEmployee(id: Long) {
        db.deleteEmployee(id)
        refreshAll()
        statusBanner = "Employee removed"
    }

    fun setDraftStatus(employeeId: Long, status: AttendanceStatus) {
        dailyDrafts = dailyDrafts.map { item ->
            if (item.employeeId == employeeId) item.copy(status = status, isMarked = true) else item
        }
    }

    fun setDraftNote(employeeId: Long, note: String) {
        dailyDrafts = dailyDrafts.map { item ->
            if (item.employeeId == employeeId) item.copy(note = note) else item
        }
    }

    fun markAllPresent() {
        dailyDrafts = dailyDrafts.map { it.copy(status = AttendanceStatus.Present, isMarked = true) }
    }

    fun saveAttendance() {
        db.saveAttendanceBulk(selectedDate, dailyDrafts)
        refreshAll()
        statusBanner = "Attendance saved for $selectedDate"
    }

    fun saveSalaryRules(next: SalarySettings) {
        db.saveSalarySettings(next)
        refreshAll()
        statusBanner = "Salary calculation rules updated"
    }

    fun shareCsvReport(context: Context, isSalaryReport: Boolean) {
        val dir = File(context.cacheDir, "reports").apply { mkdirs() }
        val fileName = if (isSalaryReport) {
            "EasyHR_Salary_Report_$selectedMonth.csv"
        } else {
            "EasyHR_Attendance_Report_$selectedMonth.csv"
        }
        val file = File(dir, fileName)
        val sb = StringBuilder()
        if (isSalaryReport) {
            sb.appendLine("Employee ID,Name,Department,Monthly Salary,Present Days,Leave Days,Absent Days,Estimated Deductions,Final Estimated Salary")
            for (row in salarySummaries) {
                sb.appendLine("${row.employeeCode},\"${row.name}\",\"${row.department}\",${row.monthlySalary},${row.presentDays},${row.leaveDays},${row.absentDays},${row.totalDeductions},${row.finalEstimatedSalary}")
            }
        } else {
            sb.appendLine("Employee ID,Name,Department,Present Days,Leave Days,Absent Days")
            for (row in salarySummaries) {
                sb.appendLine("${row.employeeCode},\"${row.name}\",\"${row.department}\",${row.presentDays},${row.leaveDays},${row.absentDays}")
            }
        }
        file.writeText(sb.toString())

        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/csv"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Share EasyHR Report"))
    }
}
