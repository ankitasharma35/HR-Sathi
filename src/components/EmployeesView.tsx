import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Employee } from '../types/hr.ts';
import { formatMoney } from '../utils/format.ts';
import { EmployeeAvatar } from './EmployeeAvatar.tsx';

interface EmployeesViewProps {
  employees: Employee[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
}

interface EmployeeFormState {
  employee_code: string;
  name: string;
  department: string;
  monthly_salary: string;
}

const DEFAULT_DEPARTMENTS = [
  'Operations',
  'Sales',
  'Engineering',
  'Customer Support',
  'Finance',
  'Administration',
];

export function EmployeesView({ employees, currencySymbol, onRefresh }: EmployeesViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormState>({
    employee_code: '',
    name: '',
    department: 'Operations',
    monthly_salary: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation state
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const departments = useMemo(() => {
    const set = new Set<string>(DEFAULT_DEPARTMENTS);
    employees.forEach((e) => set.add(e.department));
    return Array.from(set).sort();
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
      const matchesQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.employee_code.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });
  }, [employees, search, deptFilter]);

  const totalPayroll = useMemo(
    () => filteredEmployees.reduce((sum, e) => sum + e.monthly_salary, 0),
    [filteredEmployees]
  );

  function suggestNextCode(): string {
    let maxNum = 100;
    for (const emp of employees) {
      const match = emp.employee_code.match(/(\d+)$/);
      if (match) {
        maxNum = Math.max(maxNum, Number(match[1]));
      }
    }
    return `EMP-${maxNum + 1}`;
  }

  function openAddModal() {
    setEditingEmployee(null);
    setForm({
      employee_code: suggestNextCode(),
      name: '',
      department: 'Operations',
      monthly_salary: '',
    });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(emp: Employee) {
    setEditingEmployee(emp);
    setForm({
      employee_code: emp.employee_code,
      name: emp.name,
      department: emp.department,
      monthly_salary: String(emp.monthly_salary),
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    const salaryNum = Number(form.monthly_salary);
    if (!form.employee_code.trim() || !form.name.trim() || !form.department.trim()) {
      setFormError('Please fill in Employee ID, Name, and Department.');
      return;
    }
    if (!Number.isFinite(salaryNum) || salaryNum < 0) {
      setFormError('Please enter a valid monthly salary (0 or higher).');
      return;
    }

    setSubmitting(true);
    try {
      const url = editingEmployee ? `/api/employees/${editingEmployee.id}` : '/api/employees';
      const method = editingEmployee ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_code: form.employee_code.trim(),
          name: form.name.trim(),
          department: form.department.trim(),
          monthly_salary: salaryNum,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setFormError(payload.error || 'Could not save employee.');
        return;
      }
      await onRefresh();
      setModalOpen(false);
    } catch {
      setFormError('Network error while saving employee.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deletingEmployee) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/employees/${deletingEmployee.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await onRefresh();
        setDeletingEmployee(null);
      }
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, or department..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/15 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Employee
        </button>
      </div>

      {/* Excel-Style Employee Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Employee Directory</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredEmployees.length} of {employees.length} employees · Click Edit to update salary or details
            </p>
          </div>
          <div className="text-sm text-slate-600 tabular-nums bg-white px-3.5 py-1.5 rounded-xl border border-slate-200">
            Total Base Salaries:{' '}
            <strong className="text-blue-700">{formatMoney(totalPayroll, currencySymbol)}</strong>
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-4">
              {employees.length === 0
                ? 'Your employee sheet is empty. Add your first team member to get started.'
                : 'No employees match your search or department filter.'}
            </p>
            {employees.length === 0 ? (
              <button
                type="button"
                onClick={openAddModal}
                className="min-h-[42px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                Add First Employee
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDeptFilter('All');
                }}
                className="min-h-[40px] px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-xl border border-blue-200 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Touch Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredEmployees.map((emp) => (
                <div key={emp.id} className="p-4 flex items-center justify-between gap-3 bg-white">
                  <div className="flex items-center gap-3 min-w-0">
                    <EmployeeAvatar name={emp.name} />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{emp.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        <span className="font-mono">{emp.employee_code}</span> · {emp.department}
                      </div>
                      <div className="text-sm font-mono font-bold text-blue-700 mt-0.5 tabular-nums">
                        {formatMoney(emp.monthly_salary, currencySymbol)} / mo
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(emp)}
                      aria-label={`Edit ${emp.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEmployee(emp)}
                      aria-label={`Delete ${emp.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="sheet-table text-sm">
              <thead>
                <tr className="bg-blue-50/70 text-left text-xs font-semibold text-slate-700">
                  <th className="py-3 px-4 border-r border-slate-200/80 w-12 text-center">#</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee ID</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Employee Name</th>
                  <th className="py-3 px-4 border-r border-slate-200/80">Department</th>
                  <th className="py-3 px-4 border-r border-slate-200/80 text-right">Monthly Salary</th>
                  <th className="py-3 px-4 text-right w-44">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, idx) => (
                  <tr
                    key={emp.id}
                    className="even:bg-slate-50/40 hover:bg-blue-50/40 transition-colors"
                  >
                    <td className="py-3 px-4 text-center text-xs text-slate-400 tabular-nums border-r border-slate-100">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {emp.employee_code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar name={emp.name} />
                        <span>{emp.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {emp.department}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                      {formatMoney(emp.monthly_salary, currencySymbol)}
                    </td>
                    <td className="py-2 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(emp)}
                          className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingEmployee(emp)}
                          className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-blue-50/50 font-semibold text-slate-900">
                  <td colSpan={4} className="py-3.5 px-4 text-right border-r border-slate-200">
                    Total ({filteredEmployees.length} employees)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-900 border-r border-slate-200">
                    {formatMoney(totalPayroll, currencySymbol)}
                  </td>
                  <td className="py-3.5 px-4" />
                </tr>
              </tfoot>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="employee-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-blue-50/70 to-white">
              <h3 id="employee-modal-title" className="text-base font-bold text-slate-900">
                {editingEmployee ? 'Edit Employee Details' : 'Add New Employee'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Employee Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Sarah Johnson"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Employee ID
                </label>
                <input
                  type="text"
                  required
                  value={form.employee_code}
                  onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
                  placeholder="e.g. EMP-109"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  required
                  list="easyhr-departments"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. Operations"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="easyhr-departments">
                  {departments.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Monthly Salary ({currencySymbol})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.monthly_salary}
                  onChange={(e) => setForm({ ...form, monthly_salary: e.target.value })}
                  placeholder="e.g. 4000"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  {submitting ? 'Saving...' : editingEmployee ? 'Save Changes' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingEmployee && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Remove Employee?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to remove <strong>{deletingEmployee.name}</strong> (
              <span className="font-mono">{deletingEmployee.employee_code}</span>)? This will also
              remove their saved attendance records.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingEmployee(null)}
                className="min-h-[40px] px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl cursor-pointer"
              >
                Keep Employee
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={confirmDelete}
                className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer"
              >
                {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
