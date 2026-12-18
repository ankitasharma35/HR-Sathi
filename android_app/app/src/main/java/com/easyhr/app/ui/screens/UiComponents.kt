package com.easyhr.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easyhr.app.data.AttendanceStatus
import com.easyhr.app.ui.theme.AbsentRed
import com.easyhr.app.ui.theme.AbsentRedBg
import com.easyhr.app.ui.theme.LeaveAmber
import com.easyhr.app.ui.theme.LeaveAmberBg
import com.easyhr.app.ui.theme.PresentGreen
import com.easyhr.app.ui.theme.PresentGreenBg
import java.util.Locale

fun formatCurrency(amount: Double, symbol: String): String {
    return "$symbol${String.format(Locale.US, "%,.2f", amount)}"
}

@Composable
fun StatusBadge(status: AttendanceStatus, isMarked: Boolean = true) {
    val (bg, border, fg, icon, label) = when {
        !isMarked -> listOf(Color(0xFFF1F5F9), Color(0xFFE2E8F0), Color(0xFF64748B), Icons.Default.Schedule, "Not Marked")
        status == AttendanceStatus.Present -> listOf(PresentGreenBg, Color(0xFFA7F3D0), PresentGreen, Icons.Default.CheckCircle, "Present")
        status == AttendanceStatus.Absent -> listOf(AbsentRedBg, Color(0xFFFECDD3), AbsentRed, Icons.Default.Cancel, "Absent")
        else -> listOf(LeaveAmberBg, Color(0xFFFDE68A), LeaveAmber, Icons.Default.Schedule, "Leave")
    }

    Surface(
        color = bg as Color,
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, border as Color),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Icon(
                imageVector = icon as androidx.compose.ui.graphics.vector.ImageVector,
                contentDescription = null,
                tint = fg as Color,
                modifier = Modifier.size(14.dp),
            )
            Text(
                text = label as String,
                color = fg,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
            )
        }
    }
}
