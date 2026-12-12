import React, { useState } from 'react';
import { Mail, Eye, CheckCircle, Clock, Inbox } from 'lucide-react';
import { format } from 'date-fns';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, Column } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormSelect, FormTextarea } from '../../components/forms/FormInput';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { contactService } from '../../services/contactService';
import type { ContactEnquiry, ContactEnquiryStatus } from '../../types';

const statusLabels: Record<ContactEnquiryStatus, string> = {
  new: 'New',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

const statusBadgeVariant: Record<ContactEnquiryStatus, string> = {
  new: 'pending',
  in_progress: 'in-progress',
  resolved: 'completed',
};

export const ContactEnquiries: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<'all' | ContactEnquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ContactEnquiry | null>(null);
  const [editStatus, setEditStatus] = useState<ContactEnquiryStatus>('new');
  const [adminResponse, setAdminResponse] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, isLoading, error, refetch } = useApi(
    () => contactService.listAdmin({
      status_filter: statusFilter === 'all' ? '' : statusFilter,
      search,
      page_size: 50,
    }),
    [statusFilter, search]
  );

  const enquiries = data?.items ?? [];
  const counts = data?.counts ?? { new: 0, in_progress: 0, resolved: 0 };
  const totalAll = (counts.new ?? 0) + (counts.in_progress ?? 0) + (counts.resolved ?? 0);

  const openDetail = (item: ContactEnquiry) => {
    setSelected(item);
    setEditStatus(item.status);
    setAdminResponse(item.adminResponse ?? '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await contactService.updateAdmin(selected.id, {
        status: editStatus,
        admin_response: adminResponse.trim() || undefined,
      });
      setSelected(updated);
      toast.success('Enquiry updated', `Status set to ${statusLabels[updated.status]}.`);
      refetch();
      setSelected(null);
    } catch {
      toast.error('Update failed', 'Could not update the enquiry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<ContactEnquiry>[] = [
    {
      key: 'name',
      header: 'Sender',
      render: (item) => (
        <div>
          <p className="text-sm font-medium text-main-text">{item.name}</p>
          <p className="text-xs text-secondary-text">{item.email}</p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (item) => (
        <div>
          <p className="text-sm text-main-text capitalize">{item.subject}</p>
          <p className="text-xs text-secondary-text line-clamp-1 max-w-xs">{item.message}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <StatusBadge status={statusBadgeVariant[item.status]} size="sm" />
      ),
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (item) => (
        <span className="text-xs text-secondary-text">
          {item.createdAt ? format(new Date(item.createdAt), 'MMM d, yyyy') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item) => (
        <div className="flex justify-end">
          <button
            onClick={() => openDetail(item)}
            className="btn-secondary btn-sm"
          >
            <Eye size={13} />View
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Contact Enquiries</h1>
        <p className="page-subtitle">Review and respond to public contact & support enquiries</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Enquiries', value: totalAll, icon: Inbox, color: 'text-primary' },
          { label: 'New', value: counts.new ?? 0, icon: Mail, color: 'text-warning' },
          { label: 'In Progress', value: counts.in_progress ?? 0, icon: Clock, color: 'text-teal' },
          { label: 'Resolved', value: counts.resolved ?? 0, icon: CheckCircle, color: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-secondary-text uppercase tracking-wide font-semibold">{s.label}</p>
                <p className={`text-2xl font-heading font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
              <div className="p-2 bg-mint rounded-lg">
                <s.icon size={16} className="text-primary" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-1 p-1 bg-white border border-border rounded-lg">
          {(['all', 'new', 'in_progress', 'resolved'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors ${
                statusFilter === st ? 'bg-primary text-white' : 'text-secondary-text hover:bg-ivory'
              }`}
            >
              {st === 'all' ? 'All' : statusLabels[st]}
            </button>
          ))}
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name, email, or subject…" className="flex-1 max-w-sm" />
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ApiErrorState error={error} onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          data={enquiries}
          keyExtractor={e => e.id}
          emptyMessage="No contact enquiries found"
        />
      )}

      {/* Detail & Response Modal */}
      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Enquiry #${selected.id}` : 'Enquiry'}
        size="lg"
      >
        {selected && (
          <form onSubmit={handleSave} className="p-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-lg bg-ivory border border-border text-sm">
              <div>
                <p className="text-xs text-secondary-text">Sender</p>
                <p className="font-semibold text-main-text">{selected.name}</p>
                <p className="text-xs text-primary">{selected.email}</p>
                {selected.phone && <p className="text-xs text-secondary-text mt-0.5">{selected.phone}</p>}
              </div>
              <div>
                <p className="text-xs text-secondary-text">Subject & Received</p>
                <p className="font-semibold text-main-text capitalize">{selected.subject}</p>
                <p className="text-xs text-secondary-text mt-0.5">
                  {selected.createdAt ? format(new Date(selected.createdAt), 'MMM d, yyyy h:mm a') : '—'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-secondary-text uppercase tracking-wide mb-1.5">Message</p>
              <div className="p-4 rounded-lg bg-white border border-border text-sm text-main-text whitespace-pre-wrap leading-relaxed">
                {selected.message}
              </div>
            </div>

            <FormSelect
              label="Enquiry Status"
              value={editStatus}
              onChange={e => setEditStatus(e.target.value as ContactEnquiryStatus)}
              options={[
                { value: 'new', label: 'New' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'resolved', label: 'Resolved' },
              ]}
            />

            <FormTextarea
              label="Administrative Response / Notes"
              value={adminResponse}
              onChange={e => setAdminResponse(e.target.value)}
              rows={4}
              placeholder="Record internal handling notes or response sent to visitor…"
            />

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="btn-ghost flex-1">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving…' : 'Save Update'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
