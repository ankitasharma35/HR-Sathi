package com.easyhr.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.EventAvailable
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.People
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.lifecycle.viewmodel.compose.viewModel
import com.easyhr.app.ui.EasyHrTab
import com.easyhr.app.ui.EasyHrViewModel
import com.easyhr.app.ui.screens.AttendanceScreen
import com.easyhr.app.ui.screens.DashboardScreen
import com.easyhr.app.ui.screens.EmployeesScreen
import com.easyhr.app.ui.screens.ReportsScreen
import com.easyhr.app.ui.screens.SalaryCalculatorScreen
import com.easyhr.app.ui.theme.CanvasBackground
import com.easyhr.app.ui.theme.EasyHrTheme
import com.easyhr.app.ui.theme.SoftBluePrimary

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            EasyHrTheme {
                EasyHrAndroidApp()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EasyHrAndroidApp(vm: EasyHrViewModel = viewModel()) {
    Scaffold(
        containerColor = CanvasBackground,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "EasyHR",
                        fontWeight = FontWeight.Bold,
                        color = SoftBluePrimary,
                    )
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White),
            )
        },
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                EasyHrTab.entries.forEach { tab ->
                    val icon = when (tab) {
                        EasyHrTab.Dashboard -> Icons.Default.Home
                        EasyHrTab.Employees -> Icons.Default.People
                        EasyHrTab.Attendance -> Icons.Default.EventAvailable
                        EasyHrTab.Salary -> Icons.Default.Calculate
                        EasyHrTab.Reports -> Icons.Default.Assessment
                    }
                    NavigationBarItem(
                        selected = vm.selectedTab == tab,
                        onClick = { vm.selectTab(tab) },
                        icon = { Icon(icon, contentDescription = tab.label) },
                        label = { Text(tab.label) },
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            when (vm.selectedTab) {
                EasyHrTab.Dashboard -> DashboardScreen(vm)
                EasyHrTab.Employees -> EmployeesScreen(vm)
                EasyHrTab.Attendance -> AttendanceScreen(vm)
                EasyHrTab.Salary -> SalaryCalculatorScreen(vm)
                EasyHrTab.Reports -> ReportsScreen(vm)
            }
        }
    }
}
