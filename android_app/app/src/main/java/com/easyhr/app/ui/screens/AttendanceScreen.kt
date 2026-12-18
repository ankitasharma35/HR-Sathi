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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.data.AttendanceStatus
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.LeaveAmber
import com.easyhr.app.ui.theme.PresentGreen
import com.easyhr.app.ui.theme.SoftBluePrimary
import com.easyhr.app.ui.theme.TextDark
import com.easyhr.app.ui.theme.TextMuted

@Composable
fun AttendanceScreen(vm: EasyHrViewModel) {
    Column(modifier = Modifier.fillMaxSize()) {
        // Date Navigation Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { vm.shiftDay(-1) }) {
                    Icon(Icons.Default.ChevronLeft, contentDescription = "Previous Day")
                }
                Text(
                    text = vm.selectedDate,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                    color = TextDark,
                )
                IconButton(onClick = { vm.shiftDay(1) }) {
                    Icon(Icons.Default.ChevronRight, contentDescription = "Next Day")
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { vm.markAllPresent() }, shape = RoundedCornerShape(10.dp)) {
                    Text("All Present", fontSize = 12.sp)
                }
                Button(
                    onClick = { vm.saveAttendance() },
                    colors = ButtonDefaults.buttonColors(containerColor = SoftBluePrimary),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text("Save", fontWeight = FontWeight.SemiBold)
                }
            }
        }

        vm.statusBanner?.let { msg ->
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFFECFDF5)),
                border = BorderStroke(1.dp, Color(0xFFA7F3D0)),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 4.dp),
            ) {
                Text(
                    text = msg,
                    color = PresentGreen,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp,
                    modifier = Modifier.padding(12.dp),
                )
            }
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(vm.dailyDrafts, key = { it.employeeId }) { row ->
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
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column {
                                Text(row.name, fontWeight = FontWeight.Bold, color = TextDark, fontSize = 15.sp)
                                Text("${row.employeeCode} · ${row.department}", color = TextMuted, fontSize = 12.sp)
                            }
                            StatusBadge(status = row.status, isMarked = row.isMarked)
                        }

                        Spacer(Modifier.height(10.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            StatusOptionButton(
                                label = "Present",
                                selected = row.status == AttendanceStatus.Present,
                                activeColor = PresentGreen,
                                onClick = { vm.setDraftStatus(row.employeeId, AttendanceStatus.Present) },
                                modifier = Modifier.weight(1f),
                            )
                            StatusOptionButton(
                                label = "Absent",
                                selected = row.status == AttendanceStatus.Absent,
                                activeColor = AbsentRed,
                                onClick = { vm.setDraftStatus(row.employeeId, AttendanceStatus.Absent) },
                                modifier = Modifier.weight(1f),
                            )
                            StatusOptionButton(
                                label = "Leave",
                                selected = row.status == AttendanceStatus.Leave,
                                activeColor = LeaveAmber,
                                onClick = { vm.setDraftStatus(row.employeeId, AttendanceStatus.Leave) },
                                modifier = Modifier.weight(1f),
                            )
                        }

                        Spacer(Modifier.height(8.dp))

                        OutlinedTextField(
                            value = row.note,
                            onValueChange = { vm.setDraftNote(row.employeeId, it) },
                            placeholder = { Text("Optional note...", fontSize = 12.sp) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun StatusOptionButton(
    label: String,
    selected: Boolean,
    activeColor: Color,
    onClick: () -> Unit,
    modifier: Modifier,
) {
    Button(
        onClick = onClick,
        modifier = modifier,
        shape = RoundedCornerShape(10.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = if (selected) activeColor else Color(0xFFF1F5F9),
            contentColor = if (selected) Color.White else TextDark,
        ),
        contentPadding = PaddingValues(vertical = 10.dp),
    ) {
        Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
    }
}
