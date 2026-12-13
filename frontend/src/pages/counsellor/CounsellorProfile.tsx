import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, Clock, Award, Edit2, Save, X, Calendar, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { FormInput, FormTextarea } from '../../components/forms/FormInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService, type CounsellorWeeklyAvailability } from '../../services/counsellorService';

export const CounsellorProfile: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [availability, setAvailability] = useState('available');
  const [saving, setSaving] = useState(false);

  const { data: profile, isLoading, error, refetch } = useApi<Record<string, unknown>>(
    () => counsellorService.getProfile(),
    [user?.id],
    {
      initialData: undefined,
    }
  );

  const { data: weeklyAvail } = useApi<CounsellorWeeklyAvailability>(
    () => counsellorService.getAvailability(),
    [user?.id]
  );

  React.useEffect(() => {
    if (profile) {
      setBio((profile.bio as string | undefined) ?? '');
      setPhone((profile.phone as string | undefined) ?? '');
      setAvailability((profile.availability_status as string | undefined) ?? 'available');
    }
  }, [profile]);

  const save = async () => {
    setSaving(true);
    try {
      await counsellorService.updateProfile({ bio, phone, availability_status: availability });
      updateUser({ phone });
      setEditing(false);
      toast.success('Profile updated', 'Your profile changes have been saved.');
      refetch();
    } catch {
      toast.error('Save failed', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Profile</h1></div>
        <LoadingSkeleton rows={5} />
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Profile</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const p = profile as Record<string, unknown>;
  const initials = ((p.name as string) ?? '')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="page-header mb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your professional profile, status, and consultation details</p>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="btn-secondary btn-sm rounded-full self-start sm:self-auto">
            <Edit2 size={14} /> Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="btn-ghost btn-sm rounded-full">
              <X size={14} /> Cancel
            </button>
            <button onClick={save} disabled={saving} className="btn-marigold btn-sm rounded-full">
              <Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Identity Summary Card */}
        <TiltCard className="card p-7 text-center bg-white h-fit">
          <div className="w-20 h-20 bg-gradient-to-br from-aubergine to-aubergine-700 rounded-2xl flex items-center justify-center text-marigold text-2xl font-ui font-bold mx-auto mb-4 shadow-card">
            {initials}
          </div>
          <h2 className="text-xl font-heading font-bold text-aubergine">{p.name as string}</h2>
          <p className="text-sm font-ui font-medium text-mocha mt-0.5">{p.title as string}</p>
          <div className="mt-3 flex justify-center">
            <StatusBadge status={availability} />
          </div>

          {editing && (
            <div className="mt-4">
              <select
                value={availability}
                onChange={e => setAvailability(e.target.value)}
                className="form-input text-sm text-center"
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-ice-silver space-y-3 text-sm">
            <div className="flex items-center justify-center gap-1.5">
              <Star size={15} className="text-marigold fill-marigold" />
              <span className="font-ui font-bold text-aubergine">{p.rating as number}</span>
              <span className="text-xs text-secondary-text">rating</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-ui text-secondary-text">
              <Award size={14} className="text-aubergine" />
              <span>{p.total_sessions as number} sessions completed</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-ui text-secondary-text">
              <Clock size={14} className="text-aubergine" />
              <span>{p.experience as number} years experience</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs font-ui text-secondary-text">
              <MapPin size={14} className="text-aubergine flex-shrink-0" />
              <span>{p.location as string}</span>
            </div>
          </div>
        </TiltCard>

        {/* Details Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="card p-6 bg-white">
            <h3 className="text-base font-heading font-bold text-aubergine mb-3">Professional Bio</h3>
            {editing ? (
              <FormTextarea value={bio} onChange={e => setBio(e.target.value)} rows={5} />
            ) : (
              <p className="text-sm text-secondary-text leading-relaxed">{bio || '—'}</p>
            )}
          </div>

          <div className="card p-6 bg-white">
            <h3 className="text-base font-heading font-bold text-aubergine mb-3">Contact Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text mb-1">Email</p>
                <p className="text-sm font-ui font-semibold text-aubergine">{p.email as string}</p>
              </div>
              <div>
                {editing ? (
                  <FormInput label="Phone" value={phone} onChange={e => setPhone(e.target.value)} />
                ) : (
                  <>
                    <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text mb-1">Phone</p>
                    <p className="text-sm font-ui font-semibold text-aubergine">{phone || '—'}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="card p-6 bg-white">
              <h3 className="text-base font-heading font-bold text-aubergine mb-3">Qualifications</h3>
              <div className="flex flex-wrap gap-2">
                {((p.qualifications as string[]) ?? []).map((q: string) => (
                  <span key={q} className="px-3 py-1.5 bg-lavender text-aubergine text-xs font-ui font-semibold rounded-xl">
                    {q}
                  </span>
                ))}
              </div>
            </div>

            <div className="card p-6 bg-white">
              <h3 className="text-base font-heading font-bold text-aubergine mb-3">Specialisations</h3>
              <div className="flex flex-wrap gap-2">
                {((p.specialisations as string[]) ?? []).map((s: string) => (
                  <span key={s} className="px-3 py-1.5 bg-ivory border border-ice-silver text-secondary-text text-xs font-ui rounded-xl">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {weeklyAvail && (
            <div className="card p-6 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-heading font-bold text-aubergine flex items-center gap-2">
                  <Calendar size={17} className="text-marigold-600" />
                  Weekly Availability ({weeklyAvail.timezone})
                </h3>
                <Link to="/counsellor/calendar" className="text-xs font-ui font-semibold text-aubergine hover:underline flex items-center gap-1">
                  Configure in Calendar <ArrowRight size={12} />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {weeklyAvail.days.map(d => {
                  const activePeriods = d.is_active ? d.periods.filter(pr => pr.is_enabled) : [];
                  return (
                    <div key={d.day_of_week} className="flex items-center justify-between p-3 rounded-xl bg-ivory border border-ice-silver text-xs font-ui">
                      <span className="font-semibold text-aubergine">{d.day_name}</span>
                      <span className="text-secondary-text">
                        {activePeriods.length > 0
                          ? activePeriods.map(pr => `${pr.start_time}–${pr.end_time}`).join(', ')
                          : 'Unavailable'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
