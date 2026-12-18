# EasyHR – Native Android App (Kotlin + Jetpack Compose + SQLite)

This folder contains the native Android Studio project for **EasyHR – Employee Attendance & Salary Manager**.

## Option A: Install directly on Android from the Web App (No Android Studio needed)
1. Open the running EasyHR web app URL in **Chrome** on your Android phone.
2. Tap **Install App** in the top bar (or Chrome's **⋮ Menu → Install app**).
3. EasyHR installs onto your Android home screen with its app icon and works fullscreen.

## Option B: Build a Native APK in Android Studio
1. Open **Android Studio** and select **Open** → choose the `android_app/` folder.
2. Wait for Gradle sync to finish.
3. Connect your Android phone (with USB Debugging enabled) or start an Android Emulator.
4. Click the green **Run ▶** button (or choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**).

## Included Features
- **Dashboard**: Total staff, Present/Absent/Leave counts, estimated monthly payroll, and color-coded status badges.
- **Employees**: Add, edit, and delete staff with local SQLite persistence (`easyhr.db`) and 8 sample employees pre-loaded.
- **Attendance**: Pick any date, tap Present / Absent / Leave buttons, add optional notes, and save.
- **Salary Calculator**: Customizable illustrative formula (working days, absent deduction rule, leave policy).
- **Reports**: Preview Monthly Attendance and Salary reports and share/export Excel-compatible CSV files via Android's Share Sheet.
