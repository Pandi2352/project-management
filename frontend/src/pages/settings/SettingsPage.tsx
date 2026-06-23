import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import {
  Settings,
  Palette,
  Bell,
  Check,
  Mail,
  Smartphone,
  Monitor,
  ChevronRight,
  Save,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { THEME_PRESETS, applyTheme, getSavedTheme } from '../../utils/theme';
import { FONT_PRESETS, applyFont, getSavedFont } from '../../utils/font';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/toast/ToastContext';
import { useWorkspace, useUpdateWorkspace } from '../../hooks/useSettings';
import { useUpdateProfile } from '../../hooks/useProfile';
import { getApiErrorMessage } from '../../services/apiClient';

type SettingsTab = 'general' | 'appearance' | 'notifications';

const TABS: { id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const TIMEZONES = [
  'Asia/Kolkata (UTC+5:30)',
  'UTC',
  'America/New_York (UTC-5)',
  'America/Los_Angeles (UTC-8)',
  'Europe/London (UTC+0)',
  'Europe/Paris (UTC+1)',
  'Asia/Tokyo (UTC+9)',
  'Asia/Singapore (UTC+8)',
  'Australia/Sydney (UTC+11)',
];

const LANGUAGES = ['English', 'Tamil', 'Hindi', 'French', 'German', 'Spanish', 'Japanese'];

const DEFAULT_NOTIFICATION_LABELS: Record<string, { label: string; description: string }> = {
  projectCreated: { label: 'Project Created', description: 'When a new project is added to the workspace' },
  projectUpdated: { label: 'Project Status Changed', description: 'When a project moves to a new status' },
  taskAssigned: { label: 'Task Assigned to You', description: 'When someone assigns you to a task' },
  commentMention: { label: 'Mentioned in Comment', description: 'When someone @mentions you' },
  deadlineReminder: { label: 'Deadline Reminder', description: '24 hours before a project deadline' },
  teamInvite: { label: 'Team Invitation', description: 'When someone is invited to the workspace' },
};

// ─── Shared Sub-components ────────────────────────────────────────────────────

function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-md border border-slate-200">
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-md border-2 border-transparent transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-primary' : 'bg-slate-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded bg-white transform transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function DropdownField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setMenuStyle({
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
    });
  }, []);

  const handleOpen = () => {
    updatePosition();
    setOpen((p) => !p);
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target as Node) &&
        menuRef.current && !menuRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = () => { updatePosition(); };
    window.addEventListener('scroll', handler, true);
    window.addEventListener('resize', handler);
    return () => {
      window.removeEventListener('scroll', handler, true);
      window.removeEventListener('resize', handler);
    };
  }, [open, updatePosition]);

  const menu = open
    ? ReactDOM.createPortal(
        <div
          ref={menuRef}
          style={menuStyle}
          className="bg-white border border-slate-200 rounded-md py-1 max-h-52 overflow-y-auto"
        >
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm cursor-pointer hover:bg-slate-50 transition-colors text-left ${
                opt === value ? 'text-primary font-semibold' : 'text-slate-700'
              }`}
            >
              <span>{opt}</span>
              {opt === value && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
            </button>
          ))}
        </div>,
        document.body
      )
    : null;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-600">{label}</label>
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          onClick={handleOpen}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 font-medium hover:border-primary/50 transition-colors cursor-pointer"
        >
          <span className="truncate">{value}</span>
          <ChevronRight
            className={`h-3.5 w-3.5 text-slate-400 shrink-0 ml-2 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
          />
        </button>
        {menu}
      </div>
    </div>
  );
}

// ─── General Tab ─────────────────────────────────────────────────────────────

function GeneralSettings() {
  const toast = useToast();
  const { data: workspace, isLoading, isError, error } = useWorkspace();
  const updateWorkspace = useUpdateWorkspace();

  const [workspaceName, setWorkspaceName] = useState('');
  const [timezone, setTimezone] = useState('');
  const [language, setLanguage] = useState('');

  useEffect(() => {
    if (workspace) {
      setWorkspaceName(workspace.name);
      setTimezone(workspace.timezone);
      setLanguage(workspace.language);
    }
  }, [workspace]);

  const handleSave = async () => {
    try {
      await updateWorkspace.mutateAsync({
        name: workspaceName,
        timezone,
        language,
      });
      toast.success('Workspace settings saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save workspace settings'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <AlertCircle className="h-6 w-6 mr-2" />
        <span className="text-sm">{getApiErrorMessage(error)}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionCard title="Workspace Identity" description="Update your workspace name and branding.">
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Workspace Name</label>
            <Input
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Enter workspace name"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Workspace Logo</label>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-md bg-primary flex items-center justify-center text-white font-black text-xl shrink-0">
                IQ
              </div>
              <div>
                <button
                  type="button"
                  className="text-xs font-semibold text-primary border border-primary/30 bg-primary/5 hover:bg-primary/10 px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                >
                  Upload Logo
                </button>
                <p className="text-[11px] text-slate-400 mt-1">PNG, JPG up to 2MB. 128x128px recommended.</p>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Localization" description="Set your regional preferences for dates and language.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <DropdownField label="Timezone" value={timezone} options={TIMEZONES} onChange={setTimezone} />
          <DropdownField label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
        </div>
      </SectionCard>

      <SectionCard title="Danger Zone" description="Irreversible actions for your workspace.">
        <div className="flex items-center justify-between p-4 rounded-md border border-red-100 bg-red-50/40">
          <div>
            <p className="text-sm font-semibold text-red-700">Delete Workspace</p>
            <p className="text-xs text-red-500 mt-0.5">All projects and data will be permanently deleted.</p>
          </div>
          <button
            type="button"
            className="text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-100 px-3 py-1.5 rounded-md transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={updateWorkspace.isPending}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-bold transition-all cursor-pointer disabled:opacity-50 ${
            updateWorkspace.isSuccess ? 'bg-emerald-500 text-white' : 'bg-primary text-white hover:bg-primary-dark'
          }`}
        >
          {updateWorkspace.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : updateWorkspace.isSuccess ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {updateWorkspace.isPending ? 'Saving...' : updateWorkspace.isSuccess ? 'Saved!' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}

// ─── Appearance Tab ───────────────────────────────────────────────────────────

function AppearanceSettings() {
  const toast = useToast();
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();

  const [currentThemeId, setCurrentThemeId] = useState(user?.preferences?.theme || getSavedTheme());
  const [currentFontId, setCurrentFontId] = useState(user?.preferences?.font || getSavedFont());

  const handleTheme = (id: string) => {
    applyTheme(id);
    setCurrentThemeId(id);
  };

  const handleFont = (id: string) => {
    applyFont(id);
    setCurrentFontId(id);
  };

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        preferences: { theme: currentThemeId, font: currentFontId },
      });
      toast.success('Appearance preferences saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save appearance'));
    }
  };

  const activeFont = FONT_PRESETS.find(f => f.id === currentFontId) || FONT_PRESETS[0];

  return (
    <div className="space-y-5">
      <SectionCard title="Accent Color" description="Choose the primary brand color used across the interface.">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {THEME_PRESETS.map((preset) => {
            const isActive = preset.id === currentThemeId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleTheme(preset.id)}
                className={`group flex flex-col items-center gap-2.5 p-3 rounded-md border-2 transition-all cursor-pointer ${
                  isActive ? 'border-slate-800 bg-slate-50' : 'border-slate-200/60 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className="h-10 w-10 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
                  style={{ backgroundColor: preset.primary }}
                >
                  {isActive && <Check className="h-5 w-5 text-white" strokeWidth={3} />}
                </div>
                <span className={`text-xs font-semibold text-center leading-tight ${isActive ? 'text-slate-800' : 'text-slate-500'}`}>
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Interface Font" description="Select the typeface used throughout the application.">
        <div className="space-y-2">
          {FONT_PRESETS.map((preset) => {
            const isActive = preset.id === currentFontId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleFont(preset.id)}
                className={`w-full flex items-center justify-between p-4 rounded-md border-2 transition-all cursor-pointer text-left ${
                  isActive ? 'border-primary bg-primary/5' : 'border-slate-200/60 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-slate-800" style={{ fontFamily: preset.family }}>
                    {preset.name}
                  </span>
                  <span className="text-xs text-slate-400" style={{ fontFamily: preset.family }}>
                    The quick brown fox jumps over the lazy dog
                  </span>
                </div>
                {isActive && (
                  <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center shrink-0 ml-3">
                    <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Live Preview" description="See how your selected theme and font look together.">
        <div
          className="rounded-md border border-slate-200 overflow-hidden"
          style={{ fontFamily: activeFont.family }}
        >
          <div className="px-4 py-3 bg-white/90 border-b border-slate-100 flex items-center gap-3">
            <div className="h-5 w-5 rounded bg-primary flex items-center justify-center text-white text-[9px] font-black">IQ</div>
            <span className="text-xs font-bold text-slate-800">SprintIQ</span>
            <div className="ml-auto flex gap-2">
              <div className="h-2 w-12 rounded-full bg-primary/20" />
              <div className="h-2 w-8 rounded-full bg-slate-200" />
            </div>
          </div>
          <div className="p-4 bg-slate-50/70 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-md bg-primary/20 flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-primary" />
              </div>
              <span className="text-xs font-bold text-slate-800">Active Project</span>
              <div className="ml-auto px-2 py-0.5 rounded-full bg-primary/10 text-[10px] font-semibold text-primary">In Progress</div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200">
              <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: '65%' }} />
            </div>
            <div className="flex gap-2">
              <div className="flex-1 h-8 rounded-md bg-white border border-slate-200" />
              <div className="h-8 px-3 rounded-md bg-primary flex items-center text-white text-[10px] font-bold">Save</div>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={updateProfile.isPending}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-bold transition-all cursor-pointer disabled:opacity-50 ${
            updateProfile.isSuccess ? 'bg-emerald-500 text-white' : 'bg-primary text-white hover:bg-primary-dark'
          }`}
        >
          {updateProfile.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : updateProfile.isSuccess ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {updateProfile.isPending ? 'Saving...' : updateProfile.isSuccess ? 'Saved!' : 'Save Appearance'}
        </button>
      </div>
    </div>
  );
}


// ─── Notifications Tab ────────────────────────────────────────────────────────

function NotificationSettings() {
  const toast = useToast();
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();
  const [quietHours, setQuietHours] = useState(true);

  const notificationPrefs = user?.notificationPreferences || {};

  const update = (id: string, channel: 'email' | 'push' | 'inApp', val: boolean) => {
    const current = notificationPrefs[id] || { email: false, push: false, inApp: false };
    updateProfile.mutate({
      notificationPreferences: {
        [id]: { ...current, [channel]: val },
      },
    });
  };

  const settingsKeys = Object.keys(DEFAULT_NOTIFICATION_LABELS);

  const handleSaveAll = async () => {
    try {
      await updateProfile.mutateAsync({
        notificationPreferences: notificationPrefs,
      });
      toast.success('Notification preferences saved!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save preferences'));
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard title="Notification Preferences" description="Control which events notify you and through which channels.">
        <div className="flex items-center mb-3 px-2">
          <div className="flex-1" />
          <div className="flex items-center gap-6 pr-1">
            {[{ icon: Mail, label: 'Email' }, { icon: Smartphone, label: 'Push' }, { icon: Monitor, label: 'In-App' }].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-0.5 w-10">
                <Icon className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[10px] font-bold text-slate-400 uppercase">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {settingsKeys.map((key) => {
            const config = DEFAULT_NOTIFICATION_LABELS[key];
            const prefs = notificationPrefs[key] || { email: false, push: false, inApp: false };
            if (!config) return null;
            return (
              <div key={key} className="flex items-center py-3.5 px-2 hover:bg-slate-50/50 rounded-md transition-colors">
                <div className="flex-1 min-w-0 pr-4">
                  <p className="text-sm font-semibold text-slate-700">{config.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{config.description}</p>
                </div>
                <div className="flex items-center gap-6 shrink-0 pr-1">
                  <div className="w-10 flex justify-center">
                    <Toggle checked={prefs.email} onChange={(val) => update(key, 'email', val)} />
                  </div>
                  <div className="w-10 flex justify-center">
                    <Toggle checked={prefs.push} onChange={(val) => update(key, 'push', val)} />
                  </div>
                  <div className="w-10 flex justify-center">
                    <Toggle checked={prefs.inApp} onChange={(val) => update(key, 'inApp', val)} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Quiet Hours" description="Pause all push notifications during specified hours.">
        <div className="flex items-center gap-4">
          <Toggle checked={quietHours} onChange={setQuietHours} />
          <span className="text-sm text-slate-600">
            Enabled:{' '}
            <span className="font-semibold text-slate-800">10:00 PM – 8:00 AM</span>
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-3">
          Push notifications will be silenced during these hours. Email notifications are unaffected.
        </p>
      </SectionCard>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={updateProfile.isPending}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-bold transition-all cursor-pointer disabled:opacity-50 ${
            updateProfile.isSuccess ? 'bg-emerald-500 text-white' : 'bg-primary text-white hover:bg-primary-dark'
          }`}
        >
          {updateProfile.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : updateProfile.isSuccess ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {updateProfile.isPending ? 'Saving...' : updateProfile.isSuccess ? 'Saved!' : 'Save Preferences'}
        </button>
      </div>
    </div>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  const activeTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];
  const ActiveIcon = activeTabConfig.icon;

  return (
    <div className="flex flex-1 overflow-hidden">
      <aside className="w-56 shrink-0 border-r border-slate-200 bg-white flex flex-col py-6 px-3 gap-1">
        <div className="px-3 mb-4">
          <h1 className="text-base font-black text-slate-800 tracking-tight">Settings</h1>
          <p className="text-[11px] text-slate-400 mt-0.5">Workspace configuration</p>
        </div>

        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer text-left ${
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-800'
              }`}
            >
              <div
                className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition-all ${
                  isActive ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              {tab.label}
            </button>
          );
        })}
      </aside>

      <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center">
            <ActiveIcon className="h-4 w-4 text-primary" />
          </div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight">
            {activeTabConfig.label}
          </h2>
        </div>

        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'appearance' && <AppearanceSettings />}
        {activeTab === 'notifications' && <NotificationSettings />}
      </main>
    </div>
  );
};
