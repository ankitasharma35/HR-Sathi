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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.data.Employee
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.SoftBluePrimary
import com.easyhr.app.ui.theme.TextDark
import com.easyhr.app.ui.theme.TextMuted

@Composable
fun EmployeesScreen(vm: EasyHrViewModel) {
    var editing by remember { mutableStateOf<Employee?>(null) }
    var showForm by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "${vm.employees.size} Employees",
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
                color = TextDark,
            )
            Button(
                onClick = {
                    editing = null
                    showForm = true
                },
                colors = ButtonDefaults.buttonColors(containerColor = SoftBluePrimary),
                shape = RoundedCornerShape(12.dp),
            ) {
                Icon(Icons.Default.Add, contentDescription = null)
                Text(" Add Employee", fontWeight = FontWeight.SemiBold)
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(vm.employees, key = { it.id }) { emp ->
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
                            Text(emp.name, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                            Text("${emp.employeeCode} · ${emp.department}", color = TextMuted, fontSize = 12.sp)
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = "${formatCurrency(emp.monthlySalary, vm.salarySettings.currencySymbol)} / month",
                                color = SoftBluePrimary,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp,
                            )
                        }
                        Row {
                            IconButton(onClick = {
                                editing = emp
                                showForm = true
                            }) {
                                Icon(Icons.Default.Edit, contentDescription = "Edit", tint = SoftBluePrimary)
                            }
                            IconButton(onClick = { vm.deleteEmployee(emp.id) }) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete", tint = AbsentRed)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showForm) {
        EmployeeFormDialog(
            initial = editing,
            onDismiss = { showForm = false },
            onSave = {
                vm.saveEmployee(it)
                showForm = false
            },
        )
    }
}

@Composable
private fun EmployeeFormDialog(
    initial: Employee?,
    onDismiss: () -> Unit,
    onSave: (Employee) -> Unit,
) {
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var code by remember { mutableStateOf(initial?.employeeCode ?: "EMP-109") }
    var dept by remember { mutableStateOf(initial?.department ?: "Operations") }
    var salary by remember { mutableStateOf(initial?.monthlySalary?.toString() ?: "") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (initial == null) "Add Employee" else "Edit Employee") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Employee Name") }, singleLine = true)
                OutlinedTextField(value = code, onValueChange = { code = it }, label = { Text("Employee ID") }, singleLine = true)
                OutlinedTextField(value = dept, onValueChange = { dept = it }, label = { Text("Department") }, singleLine = true)
                OutlinedTextField(
                    value = salary,
                    onValueChange = { salary = it },
                    label = { Text("Monthly Salary") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    singleLine = true,
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val sal = salary.toDoubleOrNull() ?: 0.0
                    if (name.isNotBlank() && code.isNotBlank() && dept.isNotBlank()) {
                        onSave(
                            Employee(
                                id = initial?.id ?: 0L,
                                employeeCode = code,
                                name = name,
                                department = dept,
                                monthlySalary = sal,
                            )
                        )
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = SoftBluePrimary),
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        },
    )
}
