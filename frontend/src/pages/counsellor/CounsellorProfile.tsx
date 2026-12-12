import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, Clock, Award, Edit2, Save, X, Calendar, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { FormInput, FormTextarea } from '../../components/forms/FormInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService, type CounsellorWeeklyAvailability } from '../../services/counsellorService';

export const CounsellorProfile: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [editing, setEditing]       = useState(false);
  const [bio, setBio]               = useState('');
  const [phone, setPhone]           = useState('');
  const [availability, setAvailability] = useState('available');
  const [saving, setSaving]         = useState(false);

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

  // Seed local edit state once profile loads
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

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const p = profile as Record<string, unknown>;

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">My Profile</h1>
            <p className="page-subtitle">Manage your professional profile and availability</p>
          </div>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="btn-secondary btn-sm"><Edit2 size={15} />Edit Profile</button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setEditing(false)} className="btn-ghost btn-sm"><X size={15} />Cancel</button>
              <button onClick={save} disabled={saving} className="btn-primary btn-sm">
                <Save size={15} />{saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-6 text-center">
          <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
            {(p.name as string ?? '').split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
          </div>
          <h2 className="text-xl font-heading font-bold text-main-text">{p.name as string}</h2>
          <p className="text-sm text-teal mt-0.5">{p.title as string}</p>
          <div className="mt-3 flex justify-center">
            <StatusBadge status={availability} />
          </div>
          {editing && (
            <div className="mt-4">
              <select value={availability} onChange={e => setAvailability(e.target.value)} className="form-input text-sm text-center">
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          )}
          <div className="mt-5 pt-5 border-t border-border space-y-3">
            <div className="flex items-center justify-center gap-1.5">
              <Star size={14} className="text-warning fill-warning" />
              <span className="text-sm font-semibold">{p.rating as number}</span>
              <span className="text-xs text-secondary-text">rating</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-sm text-secondary-text">
              <Award size={14} /><span>{p.total_sessions as number} sessions completed</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-sm text-secondary-text">
              <Clock size={14} /><span>{p.experience as number} years experience</span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-sm text-secondary-text">
              <MapPin size={14} /><span className="text-center">{p.location as string}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="card p-5">
            <h3 className="font-heading font-semibold text-main-text mb-3">Professional Bio</h3>
            {editing
              ? <FormTextarea value={bio} onChange={e => setBio(e.target.value)} rows={5} />
              : <p className="text-sm text-secondary-text leading-relaxed">{bio || '—'}</p>}
          </div>
          <div className="card p-5">
            <h3 className="font-heading font-semibold text-main-text mb-3">Contact Information</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-secondary-text mb-1">Email</p>
                <p className="text-sm font-medium text-main-text">{p.email as string}</p>
              </div>
              <div>
                {editing
                  ? <FormInput label="Phone" value={phone} onChange={e => setPhone(e.target.value)} />
                  : (<><p className="text-xs text-secondary-text mb-1">Phone</p><p className="text-sm font-medium text-main-text">{phone || '—'}</p></>)}
              </div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-heading font-semibold text-main-text mb-3">Qualifications</h3>
            <div className="flex flex-wrap gap-2">
              {((p.qualifications as string[]) ?? []).map((q: string) => (
                <span key={q} className="px-3 py-1.5 bg-mint text-primary text-xs font-medium rounded-lg">{q}</span>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-heading font-semibold text-main-text mb-3">Specialisations</h3>
            <div className="flex flex-wrap gap-2">
              {((p.specialisations as string[]) ?? []).map((s: string) => (
                <span key={s} className="px-3 py-1.5 border border-border text-secondary-text text-xs rounded-lg">{s}</span>
              ))}
            </div>
          </div>

          {weeklyAvail && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading font-semibold text-main-text flex items-center gap-2">
                  <Calendar size={16} className="text-primary" /> Weekly Availability ({weeklyAvail.timezone})
                </h3>
                <Link to="/counsellor/calendar" className="text-xs text-primary hover:underline flex items-center gap-1">
                  Configure in Calendar <ArrowRight size={12} />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {weeklyAvail.days.map(d => {
                  const activePeriods = d.is_active ? d.periods.filter(pr => pr.is_enabled) : [];
                  return (
                    <div key={d.day_of_week} className="flex items-center justify-between p-2.5 rounded-lg bg-ivory border border-border text-xs">
                      <span className="font-medium text-main-text">{d.day_name}</span>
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
