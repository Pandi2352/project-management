import React, { useState, useMemo, useEffect } from 'react';
import {
  UserCircle, Lock, Save, KeyRound, Camera, ChevronDown, ChevronUp,
  Mail, Calendar, Clock, Bell, Check, X,
} from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { Select } from '../../components/common/Select';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/toast/ToastContext';
import { useUpdateProfile } from '../../hooks/useProfile';
import { profileService } from '../../services/profile.service';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate } from '../../utils/format';
import { THEME_PRESETS } from '../../utils/theme';
import { FONT_PRESETS } from '../../utils/font';
import type { UserStatus, NotificationPreferences } from '../../types/users';

const STATUS_BADGE: Record<UserStatus, 'green' | 'amber' | 'slate'> = {
  ACTIVE: 'green',
  INVITED: 'amber',
  DISABLED: 'slate',
};

const NOTIFICATION_EVENT_LABELS: Record<string, string> = {
  projectCreated: 'Project Created',
  projectUpdated: 'Project Updated',
  taskAssigned: 'Task Assigned',
  commentMention: 'Comment Mention',
  deadlineReminder: 'Deadline Reminder',
  teamInvite: 'Team Invite',
};

const CHANNEL_LABELS: Record<string, string> = {
  email: 'Email',
  push: 'Push',
  inApp: 'In-App',
};

const toggleChannel = (
  prefs: NotificationPreferences,
  event: string,
  channel: 'email' | 'push' | 'inApp',
): NotificationPreferences => ({
  ...prefs,
  [event]: { ...prefs[event], [channel]: !prefs[event]?.[channel] },
});

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const updateProfile = useUpdateProfile();

  // Profile form
  const [name, setName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [showAvatarInput, setShowAvatarInput] = useState(false);
  const [nameError, setNameError] = useState('');

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    user?.notificationPreferences ?? {} as NotificationPreferences,
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifDirty, setNotifDirty] = useState(false);

  const themeOptions = useMemo(
    () => THEME_PRESETS.map((t) => ({ value: t.id, label: t.name })),
    [],
  );

  const fontOptions = useMemo(
    () => FONT_PRESETS.map((f) => ({ value: f.id, label: f.name })),
    [],
  );

  const currentTheme = user?.preferences?.theme ?? 'royal-indigo';
  const currentFont = user?.preferences?.font ?? 'jakarta';

  useEffect(() => {
    if (user?.notificationPreferences) {
      setNotifPrefs(user.notificationPreferences);
    }
  }, [user?.notificationPreferences]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Name is required');
      return;
    }
    try {
      await updateProfile.mutateAsync({ name: name.trim(), avatarUrl: avatarUrl || undefined });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    }
  };

  const handleThemeChange = async (theme: string) => {
    try {
      await updateProfile.mutateAsync({ preferences: { theme, font: currentFont } });
      await refreshUser();
    } catch { /* ignore */ }
  };

  const handleFontChange = async (font: string) => {
    try {
      await updateProfile.mutateAsync({ preferences: { theme: currentTheme, font } });
      await refreshUser();
    } catch { /* ignore */ }
  };

  const handleSaveNotifPrefs = async () => {
    try {
      await updateProfile.mutateAsync({ notificationPreferences: notifPrefs });
      await refreshUser();
      setNotifDirty(false);
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save preferences'));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!currentPassword) errs.current = 'Current password is required';
    if (newPassword.length < 8) errs.next = 'Must be at least 8 characters';
    if (confirm !== newPassword) errs.confirm = 'Passwords do not match';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPw(true);
    try {
      await profileService.changePassword(currentPassword, newPassword);
      toast.success('Password changed');
      setCurrentPassword('');
      setNewPassword('');
      setConfirm('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPw(false);
    }
  };

  if (!user) return null;

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-3.5">
        <div className="bg-primary-glow/15 text-primary rounded-md p-2 border border-primary/25 flex items-center justify-center">
          <UserCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">My Profile</h1>
          <p className="text-xs text-slate-500 font-semibold">Manage your account</p>
        </div>
      </div>

      {/* Avatar + Account Info Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm shadow-slate-200/50">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <div className="relative group shrink-0">
            <Avatar name={user.name} size="lg" />
            <button
              type="button"
              onClick={() => setShowAvatarInput((s) => !s)}
              className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-white border border-slate-300 shadow-sm flex items-center justify-center text-slate-500 hover:text-primary hover:border-primary transition-all cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 truncate">{user.name}</h2>
              <p className="text-sm text-slate-500 truncate flex items-center gap-1.5 mt-0.5">
                <Mail className="h-3.5 w-3.5 shrink-0" /> {user.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge color="indigo">{user.role}</Badge>
              <Badge color={STATUS_BADGE[(user.status as UserStatus) ?? 'ACTIVE']}>
                {user.status ?? 'ACTIVE'}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Joined {formatDate(user.createdAt ?? new Date().toISOString())}
              </span>
              {user.lastLoginAt && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Last login {formatDate(user.lastLoginAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Avatar URL input */}
        {showAvatarInput && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Input
                  label="Avatar URL"
                  placeholder="https://example.com/avatar.png"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveProfile}
                isLoading={updateProfile.isPending}
              >
                Apply
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Profile Details */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm shadow-slate-200/50">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <UserCircle className="h-4 w-4 text-slate-400" /> Profile details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => { setName(e.target.value); setNameError(''); }}
            error={nameError}
            autoComplete="name"
          />
          <Input label="Email" value={user.email} disabled />
        </div>
        <div className="flex justify-end pt-1">
          <Button type="submit" variant="primary" size="sm" isLoading={updateProfile.isPending} icon={<Save className="h-4 w-4" />}>
            Save changes
          </Button>
        </div>
      </form>

      {/* Preferences */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm shadow-slate-200/50">
        <h3 className="text-sm font-bold text-slate-800">Preferences</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Theme</label>
            <Select value={currentTheme} options={themeOptions} onChange={handleThemeChange} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Font</label>
            <Select value={currentFont} options={fontOptions} onChange={handleFontChange} />
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          {THEME_PRESETS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleThemeChange(t.id)}
              className={`h-8 w-8 rounded-full border-2 transition-all cursor-pointer ${
                currentTheme === t.id ? 'border-slate-700 scale-110 shadow-sm' : 'border-transparent hover:scale-105'
              }`}
              style={{ backgroundColor: t.primary }}
              title={t.name}
            />
          ))}
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm shadow-slate-200/50">
        <button
          type="button"
          onClick={() => setNotifOpen((s) => !s)}
          className="w-full flex items-center justify-between p-6 cursor-pointer"
        >
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Bell className="h-4 w-4 text-slate-400" /> Notification preferences
          </h3>
          {notifOpen ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </button>

        {notifOpen && (
          <div className="px-6 pb-6 pt-0 border-t border-slate-100">
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="text-left pb-2 pr-4 font-bold">Event</th>
                    {['email', 'push', 'inApp'].map((ch) => (
                      <th key={ch} className="text-center pb-2 px-3 font-bold">{CHANNEL_LABELS[ch]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.keys(NOTIFICATION_EVENT_LABELS).map((event) => {
                    const evtPrefs = notifPrefs[event] ?? { email: true, push: false, inApp: true };
                    return (
                      <tr key={event} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-2.5 pr-4 text-slate-700 font-semibold">{NOTIFICATION_EVENT_LABELS[event]}</td>
                        {(['email', 'push', 'inApp'] as const).map((ch) => (
                          <td key={ch} className="text-center py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => {
                                setNotifPrefs(toggleChannel(notifPrefs, event, ch));
                                setNotifDirty(true);
                              }}
                              className={`h-6 w-6 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                                evtPrefs[ch]
                                  ? 'bg-primary text-white'
                                  : 'bg-slate-100 text-slate-300 hover:bg-slate-200'
                              }`}
                            >
                              {evtPrefs[ch] ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mt-4">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveNotifPrefs}
                disabled={!notifDirty}
                isLoading={updateProfile.isPending}
              >
                Save notification preferences
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm shadow-slate-200/50">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Lock className="h-4 w-4 text-slate-400" /> Change password
        </h3>
        <Input
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(e) => { setCurrentPassword(e.target.value); setPwErrors((p) => ({ ...p, current: '' })); }}
          error={pwErrors.current}
          autoComplete="current-password"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => { setNewPassword(e.target.value); setPwErrors((p) => ({ ...p, next: '' })); }}
            error={pwErrors.next}
            autoComplete="new-password"
          />
          <Input
            label="Confirm new password"
            type="password"
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setPwErrors((p) => ({ ...p, confirm: '' })); }}
            error={pwErrors.confirm}
            autoComplete="new-password"
          />
        </div>
        <div className="flex justify-end pt-1">
          <Button type="submit" variant="primary" size="sm" isLoading={savingPw} icon={<KeyRound className="h-4 w-4" />}>
            Update password
          </Button>
        </div>
      </form>
    </div>
  );
};
