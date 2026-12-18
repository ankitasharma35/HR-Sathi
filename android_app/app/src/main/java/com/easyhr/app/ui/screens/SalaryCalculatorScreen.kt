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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.data.AbsentDeductionMode
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.SoftBlueBorder
import com.easyhr.app.ui.theme.SoftBlueLight
import com.easyhr.app.ui.theme.SoftBluePrimary
import com.easyhr.app.ui.theme.TextDark
import com.easyhr.app.ui.theme.TextMuted

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SalaryCalculatorScreen(vm: EasyHrViewModel) {
    var workingDays by remember(vm.salarySettings) { mutableStateOf(vm.salarySettings.workingDaysPerMonth.toString()) }
    var absentMode by remember(vm.salarySettings) { mutableStateOf(vm.salarySettings.absentMode) }
    var absentValue by remember(vm.salarySettings) { mutableStateOf(vm.salarySettings.absentValue.toString()) }
    var leavePct by remember(vm.salarySettings) { mutableStateOf(vm.salarySettings.leaveDeductionPercent.toString()) }
    var modeExpanded by remember { mutableStateOf(false) }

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
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = "Illustrative Salary Formula (${vm.selectedMonth})",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = TextDark,
                    )
                    Text(
                        text = "Simple internal estimator (not for statutory payroll compliance). Daily Rate = Monthly Salary ÷ Working Days.",
                        fontSize = 12.sp,
                        color = Color(0xFF1E3A8A),
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = workingDays,
                            onValueChange = { workingDays = it },
                            label = { Text("Working Days") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        OutlinedTextField(
                            value = leavePct,
                            onValueChange = { leavePct = it },
                            label = { Text("Leave Ded. %") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                    }

                    ExposedDropdownMenuBox(
                        expanded = modeExpanded,
                        onExpandedChange = { modeExpanded = !modeExpanded },
                    ) {
                        OutlinedTextField(
                            value = absentMode.label,
                            onValueChange = {},
                            readOnly = true,
                            label = { Text("Absent Deduction Method") },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = modeExpanded) },
                            modifier = Modifier
                                .menuAnchor()
                                .fillMaxWidth(),
                        )
                        ExposedDropdownMenu(
                            expanded = modeExpanded,
                            onDismissRequest = { modeExpanded = false },
                        ) {
                            AbsentDeductionMode.entries.forEach { option ->
                                DropdownMenuItem(
                                    text = { Text(option.label) },
                                    onClick = {
                                        absentMode = option
                                        modeExpanded = false
                                    },
                                )
                            }
                        }
                    }

                    if (absentMode != AbsentDeductionMode.DAILY_RATE) {
                        OutlinedTextField(
                            value = absentValue,
                            onValueChange = { absentValue = it },
                            label = {
                                Text(
                                    if (absentMode == AbsentDeductionMode.FIXED_AMOUNT) {
                                        "Fixed Amount ($symbol / absent day)"
                                    } else {
                                        "Percentage of Daily Rate (%)"
                                    }
                                )
                            },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }

                    Button(
                        onClick = {
                            vm.saveSalaryRules(
                                vm.salarySettings.copy(
                                    workingDaysPerMonth = workingDays.toIntOrNull() ?: 22,
                                    absentMode = absentMode,
                                    absentValue = absentValue.toDoubleOrNull() ?: 100.0,
                                    leaveDeductionPercent = leavePct.toDoubleOrNull() ?: 0.0,
                                )
                            )
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = SoftBluePrimary),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Apply Formula", fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        items(vm.salarySummaries, key = { it.employeeId }) { row ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column {
                            Text(row.name, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                            Text("${row.employeeCode} · ${row.department}", fontSize = 12.sp, color = TextMuted)
                        }
                        Text(
                            text = formatCurrency(row.finalEstimatedSalary, symbol),
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = SoftBluePrimary,
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text("Base: ${formatCurrency(row.monthlySalary, symbol)}", fontSize = 12.sp, color = TextMuted)
                        Text("Absent: ${row.absentDays}d", fontSize = 12.sp, color = AbsentRed, fontWeight = FontWeight.SemiBold)
                        Text("Ded: -${formatCurrency(row.totalDeductions, symbol)}", fontSize = 12.sp, color = AbsentRed)
                    }
                }
            }
        }
    }
}
