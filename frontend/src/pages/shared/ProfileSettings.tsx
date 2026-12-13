import React, { useState, useEffect } from 'react';
import { User, Lock, Bell, Shield, LogOut, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { FormInput } from '../../components/forms/FormInput';
import { toast } from '../../store/toastStore';
import { studentService } from '../../services/studentService';
import { counsellorService } from '../../services/counsellorService';
import { authService } from '../../services/authService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Student } from '../../types';

type Tab = 'profile' | 'password' | 'notifications' | 'privacy';

export const ProfileSettings: React.FC = () => {
  const { user, logout, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('profile');
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState({
    appointments: true, workshops: true, trainings: true,
    reminders: true, system: true, email: false,
  });

  const [privacyPrefs, setPrivacyPrefs] = useState({
    share_anonymous: true, allow_reminders: true, include_in_reports: false,
  });

  const userId = user?.id;
  const userRole = user?.role;
  const studentProfile = userRole === 'student' ? (user as Student) : null;

  useEffect(() => {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser || !userId) return;
    setName(currentUser.name);
    setPhone(currentUser.phone ?? '');

    if (userRole === 'student') {
      studentService.getProfile()
        .then((p: Record<string, unknown>) => {
          setName((p.name as string) ?? currentUser.name);
          setPhone((p.phone as string) ?? '');
          if (p.notification_prefs) {
            setNotifPrefs(prev => ({ ...prev, ...(p.notification_prefs as Record<string, boolean>) }));
          }
          if (p.privacy_prefs) {
            setPrivacyPrefs(prev => ({ ...prev, ...(p.privacy_prefs as Record<string, boolean>) }));
          }
        })
        .catch(() => {/* fall back to store state */});
    } else {
      authService.getMe()
        .then((p: Record<string, unknown>) => {
          setName((p.name as string) ?? currentUser.name);
          setPhone((p.phone as string) ?? '');
        })
        .catch(() => {/* fall back to store state */});
    }
  }, [userId, userRole]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      if (user?.role === 'student') {
        await studentService.updateProfile({ name, phone: phone || undefined });
      } else if (user?.role === 'counsellor') {
        await counsellorService.updateProfile({ phone: phone || undefined });
      }
      updateUser({ name, phone });
      toast.success('Profile updated', 'Your profile has been saved.');
    } catch (err: unknown) {
      toast.error('Save failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    if (newPwd !== confirmPwd) {
      toast.error('Passwords do not match', 'Please ensure both passwords are the same.');
      return;
    }
    setChangingPwd(true);
    try {
      await authService.changePassword(currentPwd, newPwd, confirmPwd);
      toast.success('Password changed', 'Your password has been updated successfully.');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err: unknown) {
      toast.error('Password change failed', getApiErrorMessage(err, 'Please check your current password.'));
    } finally {
      setChangingPwd(false);
    }
  };

  const saveNotifPrefs = async () => {
    try {
      if (user?.role === 'student') {
        await studentService.updateNotificationPrefs(notifPrefs);
      }
      toast.success('Saved', 'Notification preferences updated.');
    } catch {
      toast.error('Save failed', 'Please try again.');
    }
  };

  const savePrivacyPrefs = async () => {
    try {
      if (user?.role === 'student') {
        await studentService.updatePrivacyPrefs(privacyPrefs);
      }
      toast.success('Saved', 'Privacy preferences updated.');
    } catch {
      toast.error('Save failed', 'Please try again.');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out', 'You have been signed out.');
    navigate('/');
  };

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'profile', label: 'Profile', icon: <User size={16} /> },
    { key: 'password', label: 'Password', icon: <Lock size={16} /> },
    ...(user?.role === 'student' ? [
      { key: 'notifications' as Tab, label: 'Notifications', icon: <Bell size={16} /> },
      { key: 'privacy' as Tab, label: 'Privacy', icon: <Shield size={16} /> },
    ] : []),
  ];

  const initials = user?.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() ?? 'U';

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Profile &amp; Settings</h1>
        <p className="page-subtitle">Manage your account details, security, and preferences</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="card p-3 h-fit bg-white">
          <div className="text-center p-5 border-b border-ice-silver mb-2">
            <div className="w-16 h-16 bg-gradient-to-br from-aubergine to-aubergine-700 rounded-2xl flex items-center justify-center text-marigold text-xl font-ui font-bold mx-auto mb-3 shadow-sm">
              {initials}
            </div>
            <p className="font-heading font-bold text-base text-aubergine">{user?.name}</p>
            <p className="text-xs text-secondary-text mt-0.5 truncate">{user?.email}</p>
            <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-lavender text-aubergine text-[11px] font-ui font-semibold capitalize">
              {user?.role}
            </span>
          </div>
          <nav className="space-y-1">
            {tabs.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-ui font-semibold transition-all ${
                  tab === t.key
                    ? 'bg-aubergine text-white shadow-sm'
                    : 'text-secondary-text hover:bg-lavender-light hover:text-aubergine'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
            <div className="border-t border-ice-silver my-2" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-ui font-semibold text-error hover:bg-error/5 transition-colors"
            >
              <LogOut size={16} /> Sign Out
            </button>
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {tab === 'profile' && (
            <div className="card p-7 bg-white">
              <h2 className="text-lg font-heading font-bold text-aubergine mb-5">Profile Information</h2>
              <div className="space-y-4 max-w-lg">
                <FormInput label="Full Name" value={name} onChange={e => setName(e.target.value)} />
                <FormInput
                  label="Email Address"
                  value={user?.email ?? ''}
                  disabled
                  className="bg-ivory text-secondary-text"
                  hint="Email cannot be changed"
                />
                <FormInput
                  label="Phone Number"
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+1 555 000 0000"
                />
                {studentProfile && (
                  <div className="grid sm:grid-cols-3 gap-4 pt-1">
                    <FormInput label="Student ID" value={studentProfile.studentId ?? ''} disabled className="bg-ivory text-secondary-text" />
                    <FormInput label="Department" value={studentProfile.department ?? ''} disabled className="bg-ivory text-secondary-text" />
                    <FormInput label="Year of Study" value={studentProfile.year ?? ''} disabled className="bg-ivory text-secondary-text" />
                  </div>
                )}
                <div className="pt-2">
                  <button onClick={saveProfile} disabled={saving} className="btn-marigold rounded-xl">
                    <Save size={15} /> {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'password' && (
            <div className="card p-7 bg-white">
              <h2 className="text-lg font-heading font-bold text-aubergine mb-5">Change Password</h2>
              <div className="space-y-4 max-w-lg">
                <FormInput
                  label="Current Password"
                  type="password"
                  value={currentPwd}
                  onChange={e => setCurrentPwd(e.target.value)}
                  placeholder="Enter current password"
                />
                <FormInput
                  label="New Password"
                  type="password"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                  placeholder="Minimum 8 characters, 1 uppercase, 1 number"
                />
                <FormInput
                  label="Confirm New Password"
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  placeholder="Repeat new password"
                />
                <div className="p-4 rounded-xl bg-lavender-light/60 border border-lavender space-y-1 text-xs text-secondary-text">
                  <p className="font-ui font-bold text-aubergine">Password requirements:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>At least 8 characters</li>
                    <li>At least one uppercase letter</li>
                    <li>At least one number</li>
                  </ul>
                </div>
                <button
                  onClick={savePassword}
                  disabled={changingPwd || !currentPwd || !newPwd || !confirmPwd}
                  className="btn-marigold rounded-xl"
                >
                  <Lock size={15} /> {changingPwd ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="card p-7 bg-white">
              <h2 className="text-lg font-heading font-bold text-aubergine mb-5">Notification Preferences</h2>
              <div className="space-y-3 max-w-lg">
                {[
                  { key: 'appointments', label: 'Appointment reminders', desc: 'Get notified about upcoming and confirmed appointments' },
                  { key: 'workshops', label: 'Workshop announcements', desc: 'New workshops and registration reminders' },
                  { key: 'trainings', label: 'Training updates', desc: 'Module completions and new content notifications' },
                  { key: 'reminders', label: 'Wellbeing reminders', desc: 'Daily mood check-ins and self-help prompts' },
                  { key: 'system', label: 'System notifications', desc: 'Platform updates and maintenance notices' },
                  { key: 'email', label: 'Email notifications', desc: 'Receive notifications by email' },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between py-3.5 border-b border-ice-silver/70 last:border-0">
                    <div>
                      <p className="text-sm font-ui font-semibold text-aubergine">{item.label}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative flex-shrink-0 cursor-pointer ml-4">
                      <input
                        type="checkbox"
                        checked={notifPrefs[item.key as keyof typeof notifPrefs]}
                        onChange={e => setNotifPrefs(prev => ({ ...prev, [item.key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-ice-silver rounded-full peer-checked:bg-aubergine transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" />
                    </label>
                  </div>
                ))}
                <button onClick={saveNotifPrefs} className="btn-marigold rounded-xl mt-3">
                  <Save size={15} /> Save Preferences
                </button>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="card p-7 bg-white">
              <h2 className="text-lg font-heading font-bold text-aubergine mb-5">Privacy &amp; Data Settings</h2>
              <div className="space-y-5 max-w-lg">
                <div className="bg-lavender-light/80 border border-lavender rounded-2xl p-4">
                  <p className="text-sm font-ui font-bold text-aubergine mb-1">Your data is protected</p>
                  <p className="text-xs text-secondary-text leading-relaxed">
                    All counselling sessions and personal health information are strictly confidential. Your data is never shared with third parties without your explicit consent.
                  </p>
                </div>
                {[
                  { key: 'share_anonymous', label: 'Share anonymised data for platform improvement', desc: 'Help improve WELLORA with anonymised, aggregated usage data' },
                  { key: 'allow_reminders', label: 'Allow wellbeing check-in reminders', desc: 'Receive proactive check-in prompts based on your activity' },
                  { key: 'include_in_reports', label: 'Include activity data in university reports', desc: 'Your participation (not content) may be included in aggregated reports' },
                ].map(item => (
                  <div key={item.key} className="flex items-start justify-between py-3.5 border-b border-ice-silver/70 last:border-0">
                    <div className="flex-1 mr-4">
                      <p className="text-sm font-ui font-semibold text-aubergine">{item.label}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative flex-shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={privacyPrefs[item.key as keyof typeof privacyPrefs]}
                        onChange={e => setPrivacyPrefs(prev => ({ ...prev, [item.key]: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-ice-silver rounded-full peer-checked:bg-aubergine transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" />
                    </label>
                  </div>
                ))}
                <button onClick={savePrivacyPrefs} className="btn-marigold rounded-xl">
                  <Save size={15} /> Save Privacy Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
