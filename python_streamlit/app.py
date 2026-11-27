from datetime import date
from io import BytesIO
import pandas as pd
import plotly.express as px
import streamlit as st

from database import (
    add_employee,
    delete_employee,
    get_attendance_for_date,
    get_attendance_records_df,
    get_employees_df,
    get_salary_settings,
    init_db,
    save_attendance,
    save_salary_settings,
    update_employee,
)

st.set_page_config(
    page_title="EasyHR – Employee Attendance & Salary Manager",
    layout="wide",
)

# Soft blue & crisp white styling
st.markdown(
    """
    <style>
        .stApp { background-color: #FFFFFF; }
        div[data-testid="stMetric"] {
            background-color: #F8FAFC;
            border: 1px solid #E2E8F0;
            padding: 16px;
            border-radius: 10px;
        }
        .stButton > button {
            border-radius: 8px;
            font-weight: 600;
            padding: 0.55rem 1.1rem;
        }
    </style>
    """,
    unsafe_allow_html=True,
)

init_db()


def compute_salary_table(month_prefix: str) -> pd.DataFrame:
    employees_df = get_employees_df()
    records_df = get_attendance_records_df(month_prefix)
    settings = get_salary_settings()

    if employees_df.empty:
        return pd.DataFrame()

    if records_df.empty:
        summary = pd.DataFrame(
            {
                "employee_code": employees_df["employee_code"],
                "Present Days": 0,
                "Absent Days": 0,
                "Leave Days": 0,
            }
        )
    else:
        counts = (
            records_df.groupby(["employee_code", "status"])
            .size()
            .unstack(fill_value=0)
            .reset_index()
        )
        for col in ["Present", "Absent", "Leave"]:
            if col not in counts.columns:
                counts[col] = 0
        summary = counts.rename(
            columns={
                "Present": "Present Days",
                "Absent": "Absent Days",
                "Leave": "Leave Days",
            }
        )[["employee_code", "Present Days", "Absent Days", "Leave Days"]]

    merged = employees_df.merge(summary, on="employee_code", how="left").fillna(0)
    merged["Present Days"] = merged["Present Days"].astype(int)
    merged["Absent Days"] = merged["Absent Days"].astype(int)
    merged["Leave Days"] = merged["Leave Days"].astype(int)

    working_days = max(1, settings["working_days"])
    merged["Daily Rate"] = (merged["monthly_salary"] / working_days).round(2)

    if settings["absent_rule"] == "fixed_amount":
        absent_ded = merged["Absent Days"] * settings["absent_value"]
    elif settings["absent_rule"] == "percentage":
        absent_ded = merged["Absent Days"] * merged["Daily Rate"] * (settings["absent_value"] / 100.0)
    else:
        absent_ded = merged["Absent Days"] * merged["Daily Rate"]

    leave_ded = merged["Leave Days"] * merged["Daily Rate"] * (settings["leave_deduction_pct"] / 100.0)
    merged["Estimated Deductions"] = (absent_ded + leave_ded).clip(upper=merged["monthly_salary"]).round(2)
    merged["Final Estimated Salary"] = (merged["monthly_salary"] - merged["Estimated Deductions"]).clip(lower=0).round(2)

    return merged


def to_excel_bytes(df: pd.DataFrame, sheet_name: str) -> bytes:
    output = BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name=sheet_name[:31])
    return output.getvalue()


st.sidebar.title("EasyHR")
st.sidebar.caption("Employee Attendance & Salary Manager")

page = st.sidebar.radio(
    "Go to",
    ["Dashboard", "Employees", "Attendance", "Salary Calculator", "Reports"],
)

current_month = date.today().strftime("%Y-%m")

if page == "Dashboard":
    st.title("Dashboard")
    st.caption("Simple daily overview of attendance and estimated monthly payroll.")

    selected_date = st.date_input("Snapshot Date", value=date.today())
    month_prefix = selected_date.strftime("%Y-%m")

    employees_df = get_employees_df()
    att_df = get_attendance_for_date(selected_date.isoformat())
    saved_att = att_df[att_df["is_saved"] == 1]
    salary_df = compute_salary_table(month_prefix)

    total_emp = len(employees_df)
    present_today = int((saved_att["status"] == "Present").sum())
    absent_today = int((saved_att["status"] == "Absent").sum())
    leave_today = int((saved_att["status"] == "Leave").sum())
    est_payroll = float(salary_df["Final Estimated Salary"].sum()) if not salary_df.empty else 0.0

    c1, c2, c3, c4, c5 = st.columns(5)
    c1.metric("Total Employees", total_emp)
    c2.metric("Present Today", present_today)
    c3.metric("Absent Today", absent_today)
    c4.metric("Employees on Leave", leave_today)
    c5.metric("Est. Monthly Payroll", f"${est_payroll:,.2f}")

    st.divider()
    col_left, col_right = st.columns(2)

    with col_left:
        st.subheader("Daily Attendance This Month")
        records_df = get_attendance_records_df(month_prefix)
        if records_df.empty:
            st.info("No attendance records saved for this month yet.")
        else:
            daily_counts = records_df.groupby(["date", "status"]).size().reset_index(name="Employees")
            fig = px.bar(
                daily_counts,
                x="date",
                y="Employees",
                color="status",
                barmode="stack",
                color_discrete_map={"Present": "#2563EB", "Leave": "#F59E0B", "Absent": "#E11D48"},
            )
            fig.update_layout(plot_bgcolor="white", paper_bgcolor="white", margin=dict(t=10, b=10))
            st.plotly_chart(fig, use_container_width=True)

    with col_right:
        st.subheader("Payroll by Department")
        if employees_df.empty:
            st.info("Add employees to see department payroll.")
        else:
            dept_df = employees_df.groupby("department", as_index=False)["monthly_salary"].sum()
            fig_dept = px.bar(
                dept_df,
                x="monthly_salary",
                y="department",
                orientation="h",
                color_discrete_sequence=["#2563EB"],
            )
            fig_dept.update_layout(plot_bgcolor="white", paper_bgcolor="white", margin=dict(t=10, b=10))
            st.plotly_chart(fig_dept, use_container_width=True)

elif page == "Employees":
    st.title("Employees")
    st.caption("Add, edit, or delete employee details.")

    employees_df = get_employees_df()

    with st.expander("Add New Employee", expanded=False):
        with st.form("add_emp_form", clear_on_submit=True):
            col1, col2 = st.columns(2)
            emp_name = col1.text_input("Employee Name")
            emp_code = col2.text_input("Employee ID (e.g. EMP-109)")
            emp_dept = col1.text_input("Department", value="Operations")
            emp_salary = col2.number_input("Monthly Salary ($)", min_value=0.0, step=100.0, value=3500.0)
            if st.form_submit_button("Add Employee", type="primary"):
                if emp_name.strip() and emp_code.strip() and emp_dept.strip():
                    try:
                        add_employee(emp_code, emp_name, emp_dept, emp_salary)
                        st.success(f"Added {emp_name}!")
                        st.rerun()
                    except Exception as exc:
                        st.error(f"Could not add employee: {exc}")
                else:
                    st.warning("Please fill in all fields.")

    if not employees_df.empty:
        st.dataframe(
            employees_df[["employee_code", "name", "department", "monthly_salary"]].rename(
                columns={
                    "employee_code": "Employee ID",
                    "name": "Name",
                    "department": "Department",
                    "monthly_salary": "Monthly Salary ($)",
                }
            ),
            use_container_width=True,
            hide_index=True,
        )

        st.subheader("Edit or Delete Employee")
        options = {
            f"{row['employee_code']} - {row['name']}": row
            for _, row in employees_df.iterrows()
        }
        chosen_label = st.selectbox("Select Employee", list(options.keys()))
        chosen = options[chosen_label]

        with st.form("edit_emp_form"):
            c1, c2 = st.columns(2)
            new_name = c1.text_input("Name", value=chosen["name"])
            new_code = c2.text_input("Employee ID", value=chosen["employee_code"])
            new_dept = c1.text_input("Department", value=chosen["department"])
            new_sal = c2.number_input("Monthly Salary ($)", min_value=0.0, value=float(chosen["monthly_salary"]), step=100.0)
            b1, b2 = st.columns(2)
            if b1.form_submit_button("Save Changes", type="primary"):
                update_employee(int(chosen["id"]), new_code, new_name, new_dept, new_sal)
                st.success("Employee updated!")
                st.rerun()
            if b2.form_submit_button("Delete Employee"):
                delete_employee(int(chosen["id"]))
                st.success("Employee deleted.")
                st.rerun()
    else:
        st.info("No employees found. Add your first employee above.")

elif page == "Attendance":
    st.title("Attendance")
    st.caption("Pick a date, mark Present / Absent / Leave, and save.")

    att_date = st.date_input("Select Date", value=date.today())
    att_df = get_attendance_for_date(att_date.isoformat())

    if att_df.empty:
        st.info("Add employees first in the Employees section.")
    else:
        with st.form("attendance_form"):
            records_to_save = []
            for _, row in att_df.iterrows():
                c1, c2, c3 = st.columns([2.2, 2.2, 2.0])
                c1.markdown(f"**{row['name']}** (`{row['employee_code']}`) — {row['department']}")
                statuses = ["Present", "Absent", "Leave"]
                idx = statuses.index(row["status"]) if row["status"] in statuses else 0
                chosen_status = c2.radio(
                    f"Status for {row['employee_code']}",
                    statuses,
                    index=idx,
                    horizontal=True,
                    label_visibility="collapsed",
                    key=f"att_{att_date}_{row['employee_id']}",
                )
                note = c3.text_input(
                    "Note",
                    value=row["note"],
                    placeholder="Optional note",
                    label_visibility="collapsed",
                    key=f"note_{att_date}_{row['employee_id']}",
                )
                records_to_save.append((int(row["employee_id"]), chosen_status, note))

            if st.form_submit_button("Save Attendance", type="primary"):
                save_attendance(att_date.isoformat(), records_to_save)
                st.success(f"Attendance saved for {att_date.isoformat()}!")

    st.divider()
    st.subheader("Saved Attendance Records")
    month_filter = st.text_input("Month (YYYY-MM)", value=att_date.strftime("%Y-%m"))
    history_df = get_attendance_records_df(month_filter)
    st.dataframe(history_df, use_container_width=True, hide_index=True)

elif page == "Salary Calculator":
    st.title("Salary Calculator")
    st.caption("Simple illustrative salary estimator based on monthly attendance. Not for statutory payroll compliance.")

    month_prefix = st.text_input("Month (YYYY-MM)", value=current_month)
    settings = get_salary_settings()

    with st.expander("Configure Salary Calculation Method", expanded=True):
        with st.form("salary_formula_form"):
            c1, c2, c3 = st.columns(3)
            w_days = c1.number_input("Working Days in Month", min_value=1, max_value=31, value=int(settings["working_days"]))
            rule_map = {
                "100% of Daily Rate": "daily_rate",
                "Custom % of Daily Rate": "percentage",
                "Fixed Amount per Absent Day": "fixed_amount",
            }
            reverse_map = {v: k for k, v in rule_map.items()}
            chosen_rule_label = c2.selectbox(
                "Absent Deduction Method",
                list(rule_map.keys()),
                index=list(rule_map.keys()).index(reverse_map.get(settings["absent_rule"], "100% of Daily Rate")),
            )
            abs_val = c3.number_input("Custom Value ($ or %)", min_value=0.0, value=float(settings["absent_value"]))
            leave_pct = st.selectbox(
                "Leave Day Policy",
                [0.0, 50.0, 100.0],
                format_func=lambda x: "Paid Leave (0% deduction)" if x == 0 else ("Half-Pay (50%)" if x == 50 else "Unpaid (100%)"),
                index=[0.0, 50.0, 100.0].index(float(settings["leave_deduction_pct"])) if float(settings["leave_deduction_pct"]) in [0.0, 50.0, 100.0] else 0,
            )
            if st.form_submit_button("Apply Formula", type="primary"):
                save_salary_settings(int(w_days), rule_map[chosen_rule_label], float(abs_val), float(leave_pct))
                st.success("Formula settings saved!")
                st.rerun()

    salary_df = compute_salary_table(month_prefix)
    if not salary_df.empty:
        st.dataframe(salary_df, use_container_width=True, hide_index=True)
        fig_sal = px.bar(
            salary_df,
            x="name",
            y=["monthly_salary", "Final Estimated Salary"],
            barmode="group",
            color_discrete_sequence=["#CBD5E1", "#2563EB"],
        )
        fig_sal.update_layout(plot_bgcolor="white", paper_bgcolor="white")
        st.plotly_chart(fig_sal, use_container_width=True)

elif page == "Reports":
    st.title("Reports")
    st.caption("Download monthly attendance and salary reports in Excel or CSV format.")

    month_prefix = st.text_input("Report Month (YYYY-MM)", value=current_month)
    salary_df = compute_salary_table(month_prefix)

    tab1, tab2 = st.tabs(["Monthly Attendance Report", "Employee Salary Report"])

    with tab1:
        if not salary_df.empty:
            att_report = salary_df[["employee_code", "name", "department", "Present Days", "Leave Days", "Absent Days"]]
            st.dataframe(att_report, use_container_width=True, hide_index=True)
            c1, c2 = st.columns(2)
            c1.download_button(
                "Download Attendance Excel (.xlsx)",
                data=to_excel_bytes(att_report, "Attendance Report"),
                file_name=f"EasyHR_Attendance_{month_prefix}.xlsx",
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
            c2.download_button(
                "Download Attendance CSV (.csv)",
                data=att_report.to_csv(index=False).encode("utf-8"),
                file_name=f"EasyHR_Attendance_{month_prefix}.csv",
                mime="text/csv",
            )

    with tab2:
        if not salary_df.empty:
            st.dataframe(salary_df, use_container_width=True, hide_index=True)
            c1, c2 = st.columns(2)
            c1.download_button(
                "Download Salary Excel (.xlsx)",
                data=to_excel_bytes(salary_df, "Salary Report"),
                file_name=f"EasyHR_Salary_{month_prefix}.xlsx",
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
            c2.download_button(
                "Download Salary CSV (.csv)",
                data=salary_df.to_csv(index=False).encode("utf-8"),
                file_name=f"EasyHR_Salary_{month_prefix}.csv",
                mime="text/csv",
            )
