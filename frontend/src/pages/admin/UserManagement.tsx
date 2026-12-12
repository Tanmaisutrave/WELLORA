import React, { useState } from 'react';
import { UserPlus, UserX, UserCheck } from 'lucide-react';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, Column } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormInput, FormSelect } from '../../components/forms/FormInput';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { adminService } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/apiClient';

type UserRow = Record<string, unknown>;

export const UserManagement: React.FC = () => {
  const [tab, setTab] = useState<'students' | 'counsellors'>('students');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'student',
    student_id: '', department: 'Computer Science', year: '1st Year',
    phone: '', title: 'Counselling Psychologist',
  });

  const { data: studentsData, isLoading: loadS, error: errS, refetch: refetchS } = useApi(
    () => adminService.listUsers({ role: 'student', search, page_size: 100 }),
    [search]
  );
  const { data: counsellorsData, isLoading: loadC, error: errC, refetch: refetchC } = useApi(
    () => adminService.listUsers({ role: 'counsellor', page_size: 100 }),
    []
  );

  const students   = studentsData?.items ?? [];
  const counsellors = counsellorsData?.items ?? [];

  const toggleStatus = async (user: UserRow) => {
    try {
      await adminService.setUserStatus(user.id as string, !(user.is_active as boolean));
      toast.info('User updated', `${user.name} has been ${user.is_active ? 'deactivated' : 'activated'}.`);
      tab === 'students' ? refetchS() : refetchC();
    } catch (err: unknown) {
      toast.error('Failed', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await adminService.createUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        student_id: form.role === 'student' ? form.student_id : undefined,
        department: form.role === 'student' ? form.department : undefined,
        year: form.role === 'student' ? form.year : undefined,
        phone: form.phone || undefined,
        title: form.role === 'counsellor' ? form.title : undefined,
      });
      toast.success('User created', `${form.name} has been added.`);
      setCreateOpen(false);
      setForm({
        name: '', email: '', password: '', role: 'student',
        student_id: '', department: 'Computer Science', year: '1st Year',
        phone: '', title: 'Counselling Psychologist',
      });
      refetchS();
      refetchC();
    } catch (err: unknown) {
      toast.error('Creation failed', getApiErrorMessage(err, 'Please check the form fields.'));
    } finally {
      setCreating(false);
    }
  };

  const studentColumns: Column<UserRow>[] = [
    {
      key: 'name', header: 'Student',
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
            {(s.name as string).split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-main-text">{s.name as string}</p>
            <p className="text-xs text-secondary-text">{s.email as string}</p>
          </div>
        </div>
      ),
    },
    { key: 'student_number', header: 'Student ID', render: (s) => <span className="text-xs font-mono text-secondary-text">{s.student_number as string ?? '—'}</span> },
    { key: 'department',     header: 'Department',  render: (s) => <span className="text-sm text-secondary-text">{s.department as string ?? '—'}</span> },
    { key: 'year',           header: 'Year',        render: (s) => <span className="text-sm">{s.year as string ?? '—'}</span> },
    { key: 'is_active',      header: 'Status',      render: (s) => <StatusBadge status={s.is_active ? 'active' : 'offline'} size="sm" /> },
    {
      key: 'actions', header: '',
      render: (s) => (
        <div className="flex gap-1.5 justify-end">
          <button onClick={() => toggleStatus(s)}
            className="p-1.5 text-secondary-text hover:text-error rounded transition-colors"
            title={s.is_active ? 'Deactivate' : 'Activate'}>
            {s.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
        </div>
      ),
    },
  ];

  const counsellorColumns: Column<UserRow>[] = [
    {
      key: 'name', header: 'Counsellor',
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-teal/20 rounded-full flex items-center justify-center text-teal text-xs font-bold flex-shrink-0">
            {(c.name as string).split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-main-text">{c.name as string}</p>
            <p className="text-xs text-secondary-text">{c.email as string}</p>
          </div>
        </div>
      ),
    },
    { key: 'title',               header: 'Title',       render: (c) => <span className="text-sm text-secondary-text">{c.title as string ?? '—'}</span> },
    { key: 'availability_status', header: 'Status',      render: (c) => <StatusBadge status={c.availability_status as string ?? 'offline'} size="sm" /> },
    { key: 'is_active',           header: 'Active',      render: (c) => <StatusBadge status={c.is_active ? 'active' : 'offline'} size="sm" /> },
    {
      key: 'actions', header: '',
      render: (c) => (
        <div className="flex gap-1.5 justify-end">
          <button onClick={() => toggleStatus(c)}
            className="p-1.5 text-secondary-text hover:text-error rounded transition-colors"
            title={c.is_active ? 'Deactivate' : 'Activate'}>
            {c.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
        </div>
      ),
    },
  ];

  const isLoading = tab === 'students' ? loadS : loadC;
  const error     = tab === 'students' ? errS  : errC;
  const refetch   = tab === 'students' ? refetchS : refetchC;

  return (
    <div>
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">User & Staff Management</h1>
            <p className="page-subtitle">Manage student accounts and counsellor profiles</p>
          </div>
          <button className="btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            <UserPlus size={15} />Add User
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Students',    value: students.length },
          { label: 'Active Students',   value: students.filter((s: UserRow) => s.is_active).length,  color: 'text-success' },
          { label: 'Counsellors',       value: counsellors.length,                         color: 'text-teal' },
          { label: 'Inactive Accounts', value: students.filter((s: UserRow) => !s.is_active).length,  color: 'text-secondary-text' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-2xl font-heading font-bold ${s.color ?? 'text-primary'}`}>{s.value}</p>
            <p className="text-xs text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-1 p-1 bg-white border border-border rounded-lg">
          {(['students', 'counsellors'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${tab === t ? 'bg-primary text-white' : 'text-secondary-text hover:bg-ivory'}`}>
              {t}
            </button>
          ))}
        </div>
        {tab === 'students' && (
          <SearchBar value={search} onChange={setSearch} placeholder="Search students…" className="flex-1 max-w-sm" />
        )}
      </div>

      {isLoading ? <LoadingSkeleton rows={5} /> : error ? (
        <ApiErrorState error={error} onRetry={refetch} />
      ) : tab === 'students' ? (
        <DataTable columns={studentColumns} data={students} keyExtractor={s => s.id as string} emptyMessage="No students found" />
      ) : (
        <DataTable columns={counsellorColumns} data={counsellors} keyExtractor={c => c.id as string} emptyMessage="No counsellors found" />
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create User Account" size="lg">
        <form onSubmit={handleCreateUser} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormSelect
              label="Role"
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              options={[
                { value: 'student', label: 'Student' },
                { value: 'counsellor', label: 'Counsellor' },
                { value: 'admin', label: 'Administrator' },
              ]}
              required
            />
            <FormInput
              label="Full Name"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Full name"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Email"
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="user@wellora.edu"
              required
            />
            <FormInput
              label="Initial Password"
              type="password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Min 8 chars, 1 uppercase, 1 digit"
              required
            />
          </div>
          {form.role === 'student' && (
            <div className="grid grid-cols-3 gap-4">
              <FormInput
                label="Student ID"
                value={form.student_id}
                onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}
                placeholder="SU2026010"
                required
              />
              <FormInput
                label="Department"
                value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                required
              />
              <FormSelect
                label="Year"
                value={form.year}
                onChange={e => setForm(f => ({ ...f, year: e.target.value }))}
                options={[
                  { value: '1st Year', label: '1st Year' },
                  { value: '2nd Year', label: '2nd Year' },
                  { value: '3rd Year', label: '3rd Year' },
                  { value: '4th Year', label: '4th Year' },
                  { value: 'Postgraduate', label: 'Postgraduate' },
                ]}
              />
            </div>
          )}
          {form.role === 'counsellor' && (
            <FormInput
              label="Professional Title"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              required
            />
          )}
          <FormInput
            label="Phone (optional)"
            value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            placeholder="+1 555 000 0000"
          />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={creating} className="btn-primary flex-1">
              {creating ? 'Creating…' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
