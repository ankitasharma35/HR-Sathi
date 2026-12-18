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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.LeaveAmber
import com.easyhr.app.ui.theme.PresentGreen
import com.easyhr.app.ui.theme.SoftBluePrimary
import com.easyhr.app.ui.theme.TextDark
import com.easyhr.app.ui.theme.TextMuted

@Composable
fun ReportsScreen(vm: EasyHrViewModel) {
    val context = LocalContext.current
    var showSalary by remember { mutableStateOf(false) }
    val symbol = vm.salarySettings.currencySymbol

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Button(
                onClick = { showSalary = false },
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (!showSalary) SoftBluePrimary else Color(0xFFE2E8F0),
                    contentColor = if (!showSalary) Color.White else TextDark,
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                Text("Attendance", fontWeight = FontWeight.SemiBold)
            }
            Button(
                onClick = { showSalary = true },
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (showSalary) SoftBluePrimary else Color(0xFFE2E8F0),
                    contentColor = if (showSalary) Color.White else TextDark,
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                Text("Salary Report", fontWeight = FontWeight.SemiBold)
            }
        }

        OutlinedButton(
            onClick = { vm.shareCsvReport(context, isSalaryReport = showSalary) },
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
        ) {
            Text(
                text = if (showSalary) "Export / Share Salary CSV (Excel Compatible)" else "Export / Share Attendance CSV (Excel Compatible)",
                fontWeight = FontWeight.SemiBold,
                color = SoftBluePrimary,
            )
        }

        Spacer(Modifier.height(8.dp))

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(vm.salarySummaries, key = { it.employeeId }) { row ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(row.name, fontWeight = FontWeight.Bold, color = TextDark, fontSize = 15.sp)
                        Text("${row.employeeCode} · ${row.department}", color = TextMuted, fontSize = 12.sp)
                        Spacer(Modifier.height(6.dp))
                        if (!showSalary) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text("Present: ${row.presentDays}", color = PresentGreen, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Leave: ${row.leaveDays}", color = LeaveAmber, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Absent: ${row.absentDays}", color = AbsentRed, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            }
                        } else {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text("Base: ${formatCurrency(row.monthlySalary, symbol)}", color = TextMuted, fontSize = 12.sp)
                                Text("Ded: -${formatCurrency(row.totalDeductions, symbol)}", color = AbsentRed, fontSize = 12.sp)
                                Text("Final: ${formatCurrency(row.finalEstimatedSalary, symbol)}", color = SoftBluePrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
