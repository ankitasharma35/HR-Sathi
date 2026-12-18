package com.easyhr.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.data.AttendanceStatus
import com.easyhr.app.ui.EasyHrTab
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.LeaveAmber
import com.easyhr.app.ui.theme.PresentGreen
import com.easyhr.app.ui.theme.SoftBlueBorder
import com.easyhr.app.ui.theme.SoftBlueLight
import com.easyhr.app.ui.theme.SoftBluePrimary
import com.easyhr.app.ui.theme.TextDark
import com.easyhr.app.ui.theme.TextMuted

@Composable
fun DashboardScreen(vm: EasyHrViewModel) {
    val totalEmployees = vm.employees.size
    val marked = vm.dailyDrafts.filter { it.isMarked }
    val presentToday = marked.count { it.status == AttendanceStatus.Present }
    val absentToday = marked.count { it.status == AttendanceStatus.Absent }
    val leaveToday = marked.count { it.status == AttendanceStatus.Leave }
    val estPayroll = vm.salarySummaries.sumOf { it.finalEstimatedSalary }
    val symbol = vm.salarySettings.currencySymbol

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = SoftBlueLight),
                border = BorderStroke(1.dp, SoftBlueBorder),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Snapshot Date: ${vm.selectedDate}",
                        color = SoftBluePrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "$presentToday of $totalEmployees employees present today",
                        color = TextDark,
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { vm.selectTab(EasyHrTab.Attendance) },
                            colors = ButtonDefaults.buttonColors(containerColor = SoftBluePrimary),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Mark Attendance", fontWeight = FontWeight.SemiBold)
                        }
                        OutlinedButton(
                            onClick = { vm.selectTab(EasyHrTab.Employees) },
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Add Staff")
                        }
                    }
                }
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                MetricTile("Total Staff", totalEmployees.toString(), TextDark, Modifier.weight(1f))
                MetricTile("Present", presentToday.toString(), PresentGreen, Modifier.weight(1f))
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                MetricTile("Absent", absentToday.toString(), AbsentRed, Modifier.weight(1f))
                MetricTile("On Leave", leaveToday.toString(), LeaveAmber, Modifier.weight(1f))
            }
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = SoftBluePrimary),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Estimated Monthly Payroll (${vm.selectedMonth})",
                        color = Color(0xFFDBEAFE),
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = formatCurrency(estPayroll, symbol),
                        color = Color.White,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        item {
            Text(
                text = "Today's Attendance List",
                color = TextDark,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(top = 4.dp),
            )
        }

        items(vm.dailyDrafts, key = { it.employeeId }) { row ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(row.name, fontWeight = FontWeight.SemiBold, color = TextDark, fontSize = 15.sp)
                        Text(
                            "${row.employeeCode} · ${row.department}",
                            color = TextMuted,
                            fontSize = 12.sp,
                        )
                    }
                    StatusBadge(status = row.status, isMarked = row.isMarked)
                }
            }
        }
    }
}

@Composable
private fun MetricTile(label: String, value: String, valueColor: Color, modifier: Modifier) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
        shape = RoundedCornerShape(14.dp),
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(label, color = TextMuted, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            Spacer(Modifier.height(4.dp))
            Text(value, color = valueColor, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        }
    }
}
