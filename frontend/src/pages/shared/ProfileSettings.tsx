import React, { useState, useEffect } from 'react';
import { User, Lock, Bell, Shield, LogOut, Save, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { FormInput } from '../../components/forms/FormInput';
import { toast } from '../../store/toastStore';
import { useNavigate } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { counsellorService } from '../../services/counsellorService';
import { authService } from '../../services/authService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Student } from '../../types';

type Tab = 'profile' | 'password' | 'notifications' | 'privacy';

export const ProfileSettings: React.FC = () => {
  const { user, logout, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab]           = useState<Tab>('profile');
  const [name, setName]         = useState(user?.name ?? '');
  const [phone, setPhone]       = useState(user?.phone ?? '');
  const [saving, setSaving]     = useState(false);
  const [showOld, setShowOld]   = useState(false);
  const [showNew, setShowNew]   = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd]         = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState({
    appointments: true, workshops: true, trainings: true,
    reminders: true, system: true, email: false,
  });

  const [privacyPrefs, setPrivacyPrefs] = useState({
    share_anonymous: true, allow_reminders: true, include_in_reports: false,
  });

  // Load fresh profile and preferences from backend on mount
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
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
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
    { key: 'profile',  label: 'Profile',  icon: <User size={16} /> },
    { key: 'password', label: 'Password', icon: <Lock size={16} /> },
    ...(user?.role === 'student' ? [
      { key: 'notifications' as Tab, label: 'Notifications', icon: <Bell size={16} /> },
      { key: 'privacy' as Tab,       label: 'Privacy',       icon: <Shield size={16} /> },
    ] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile & Settings</h1>
        <p className="page-subtitle">Manage your account, preferences, and privacy settings</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="card p-2 h-fit">
          <div className="text-center p-4 border-b border-border mb-2">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-xl font-bold mx-auto mb-2">
              {user?.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
            </div>
            <p className="font-semibold text-sm text-main-text">{user?.name}</p>
            <p className="text-xs text-secondary-text">{user?.email}</p>
            <span className="text-xs bg-mint text-primary px-2 py-0.5 rounded mt-1 inline-block capitalize">{user?.role}</span>
          </div>
          <nav className="space-y-0.5">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${tab === t.key ? 'bg-mint text-primary' : 'text-secondary-text hover:bg-ivory hover:text-main-text'}`}>
                {t.icon}{t.label}
              </button>
            ))}
            <div className="border-t border-border my-2" />
            <button onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium text-error hover:bg-error/5 transition-colors">
              <LogOut size={16} />Sign Out
            </button>
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">

          {/* ── Profile ── */}
          {tab === 'profile' && (
            <div className="card p-6">
              <h3 className="font-heading font-semibold text-main-text mb-5">Profile Information</h3>
              <div className="space-y-4 max-w-lg">
                <FormInput label="Full Name" value={name} onChange={e => setName(e.target.value)} />
                <FormInput label="Email Address" value={user?.email ?? ''} disabled
                  className="bg-ivory text-secondary-text" hint="Email cannot be changed" />
                <FormInput label="Phone Number" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 555 000 0000" />
                {studentProfile && (
                  <>
                    <FormInput label="Student ID"     value={studentProfile.studentId ?? ''}   disabled className="bg-ivory text-secondary-text" />
                    <FormInput label="Department"     value={studentProfile.department ?? ''}  disabled className="bg-ivory text-secondary-text" />
                    <FormInput label="Year of Study"  value={studentProfile.year ?? ''}        disabled className="bg-ivory text-secondary-text" />
                  </>
                )}
                <div className="pt-2">
                  <button onClick={saveProfile} disabled={saving} className="btn-primary">
                    <Save size={15} />{saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Password ── */}
          {tab === 'password' && (
            <div className="card p-6">
              <h3 className="font-heading font-semibold text-main-text mb-5">Change Password</h3>
              <div className="space-y-4 max-w-lg">
                <div className="relative">
                  <FormInput label="Current Password" type={showOld ? 'text' : 'password'}
                    value={currentPwd} onChange={e => setCurrentPwd(e.target.value)}
                    placeholder="Enter current password" />
                  <button onClick={() => setShowOld(v => !v)} className="absolute right-3 top-9 text-secondary-text">
                    {showOld ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <div className="relative">
                  <FormInput label="New Password" type={showNew ? 'text' : 'password'}
                    value={newPwd} onChange={e => setNewPwd(e.target.value)}
                    placeholder="Minimum 8 characters, 1 uppercase, 1 number" />
                  <button onClick={() => setShowNew(v => !v)} className="absolute right-3 top-9 text-secondary-text">
                    {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <FormInput label="Confirm New Password" type="password"
                  value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)}
                  placeholder="Repeat new password" />
                <div className="space-y-1 text-xs text-secondary-text">
                  <p>Password requirements:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>At least 8 characters</li>
                    <li>At least one uppercase letter</li>
                    <li>At least one number</li>
                  </ul>
                </div>
                <button onClick={savePassword} disabled={changingPwd || !currentPwd || !newPwd || !confirmPwd}
                  className="btn-primary">
                  <Lock size={15} />{changingPwd ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </div>
          )}

          {/* ── Notifications ── */}
          {tab === 'notifications' && (
            <div className="card p-6">
              <h3 className="font-heading font-semibold text-main-text mb-5">Notification Preferences</h3>
              <div className="space-y-4 max-w-lg">
                {[
                  { key: 'appointments', label: 'Appointment reminders',    desc: 'Get notified about upcoming and confirmed appointments' },
                  { key: 'workshops',    label: 'Workshop announcements',   desc: 'New workshops and registration reminders' },
                  { key: 'trainings',    label: 'Training updates',         desc: 'Module completions and new content notifications' },
                  { key: 'reminders',    label: 'Wellbeing reminders',      desc: 'Daily mood check-ins and self-help prompts' },
                  { key: 'system',       label: 'System notifications',     desc: 'Platform updates and maintenance notices' },
                  { key: 'email',        label: 'Email notifications',      desc: 'Receive notifications by email' },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium text-main-text">{item.label}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative flex-shrink-0 cursor-pointer ml-4">
                      <input type="checkbox"
                        checked={notifPrefs[item.key as keyof typeof notifPrefs]}
                        onChange={e => setNotifPrefs(prev => ({ ...prev, [item.key]: e.target.checked }))}
                        className="sr-only peer" />
                      <div className="w-10 h-5 bg-border rounded-full peer-checked:bg-primary transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" />
                    </label>
                  </div>
                ))}
                <button onClick={saveNotifPrefs} className="btn-primary mt-2">
                  <Save size={15} />Save Preferences
                </button>
              </div>
            </div>
          )}

          {/* ── Privacy ── */}
          {tab === 'privacy' && (
            <div className="card p-6">
              <h3 className="font-heading font-semibold text-main-text mb-5">Privacy & Data Settings</h3>
              <div className="space-y-5 max-w-lg">
                <div className="bg-mint/40 border border-primary/15 rounded-lg p-4">
                  <p className="text-sm font-semibold text-primary mb-1">Your data is protected</p>
                  <p className="text-xs text-secondary-text leading-relaxed">
                    All counselling sessions and personal health information are strictly confidential. Your data is never shared with third parties without your explicit consent.
                  </p>
                </div>
                {[
                  { key: 'share_anonymous',    label: 'Share anonymised data for platform improvement', desc: 'Help improve WELLORA with anonymised, aggregated usage data', defaultChecked: true },
                  { key: 'allow_reminders',    label: 'Allow wellbeing check-in reminders',             desc: 'Receive proactive check-in prompts based on your activity',  defaultChecked: true },
                  { key: 'include_in_reports', label: 'Include activity data in university reports',    desc: 'Your participation (not content) may be included in aggregated reports', defaultChecked: false },
                ].map(item => (
                  <div key={item.key} className="flex items-start justify-between py-3 border-b border-border last:border-0">
                    <div className="flex-1 mr-4">
                      <p className="text-sm font-medium text-main-text">{item.label}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative flex-shrink-0 cursor-pointer">
                      <input type="checkbox"
                        checked={privacyPrefs[item.key as keyof typeof privacyPrefs]}
                        onChange={e => setPrivacyPrefs(prev => ({ ...prev, [item.key]: e.target.checked }))}
                        className="sr-only peer" />
                      <div className="w-10 h-5 bg-border rounded-full peer-checked:bg-primary transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow" />
                    </label>
                  </div>
                ))}
                <button onClick={savePrivacyPrefs} className="btn-primary">
                  <Save size={15} />Save Privacy Settings
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
