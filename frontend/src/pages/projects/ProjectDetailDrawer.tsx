import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Check,
  Users,
  UserPlus,
  Palette,
  Mail,
  Search,
  Crown,
  Briefcase,
  Code2,
  Shield,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { Drawer } from '../../components/common/Drawer';
import { Button } from '../../components/common/Button';
import { Avatar } from '../../components/common/Avatar';
import { Select } from '../../components/common/Select';
import { ProjectConfigTab } from './ProjectConfigTab';
import type {
  Project,
  ProjectStatus,
  User,
  ProjectLabel,
  CustomFieldDef,
} from '../../types/projects';
import type { Team } from '../../types/users';
import { formatDate } from '../../utils/format';

interface ProjectDetailDrawerProps {
  project: Project | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedProject: Project) => Promise<void>;
  onDelete: (project: Project) => void;
  users: User[];
  teams?: Team[];
  canEdit?: boolean;
  canDelete?: boolean;
}

type DrawerTab = 'details' | 'users' | 'assign' | 'wallpaper' | 'config';

const wallpaperThemes = [
  {
    key: 'default',
    label: 'Default Slate',
    preview: 'bg-gradient-to-br from-slate-100 to-slate-200',
    desc: 'Clean & minimal',
  },
  {
    key: 'ocean',
    label: 'Ocean Breeze',
    preview: 'bg-gradient-to-br from-sky-200 via-blue-100 to-indigo-200',
    desc: 'Cool & calm',
  },
  {
    key: 'sunset',
    label: 'Sunset Glow',
    preview: 'bg-gradient-to-br from-amber-200 via-rose-100 to-purple-200',
    desc: 'Warm & vibrant',
  },
  {
    key: 'forest',
    label: 'Deep Forest',
    preview: 'bg-gradient-to-br from-emerald-200 via-teal-100 to-slate-200',
    desc: 'Fresh & natural',
  },
  {
    key: 'rose',
    label: 'Cherry Blossom',
    preview: 'bg-gradient-to-br from-pink-200 via-rose-100 to-red-100',
    desc: 'Soft & elegant',
  },
  {
    key: 'nebula',
    label: 'Nebula Space',
    preview: 'bg-gradient-to-br from-purple-200 via-indigo-100 to-fuchsia-200',
    desc: 'Bold & creative',
  },
  {
    key: 'beach',
    label: 'Sunny Beach',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Ocean waves',
  },
  {
    key: 'mountain',
    label: 'Misty Peak',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=300&q=80')]",
    desc: 'High altitudes',
  },
  {
    key: 'starry',
    label: 'Cosmic Night',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Deep space stars',
  },
  {
    key: 'aurora',
    label: 'Northern Lights',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1483347756191-4a3e26f4daf3?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Northern lights',
  },
  {
    key: 'canyon',
    label: 'Red Canyon',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Yosemite sunset',
  },
  {
    key: 'desert',
    label: 'Sand Dunes',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Desert dunes',
  },
  {
    key: 'city',
    label: 'City Skyline',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Urban lights',
  },
  {
    key: 'woodland',
    label: 'Sunlit Path',
    preview: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=300&q=80')]",
    desc: 'Forest walk',
  },
];

export const ProjectDetailDrawer: React.FC<ProjectDetailDrawerProps> = ({
  project,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
  users,
  teams = [],
  canEdit = true,
  canDelete = true,
}) => {
  const [status, setStatus] = useState<ProjectStatus>('TODO');
  const [assigneeId, setAssigneeId] = useState('');
  const [teamLeadId, setTeamLeadId] = useState('');
  const [developerIds, setDeveloperIds] = useState<string[]>([]);
  const [wallpaper, setWallpaper] = useState('default');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('details');
  const [userSearch, setUserSearch] = useState('');
  const [devSearch, setDevSearch] = useState('');

  // Project details edit states
  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [projectBudget, setProjectBudget] = useState(0);
  const [projectNotes, setProjectNotes] = useState('');

  // Synchronize local form state only when the drawer opens or the *project*
  // changes — NOT on every `project` reference change. A background react-query
  // refetch would otherwise reset the active tab and wipe in-progress selections
  // (e.g. ticking developer checkboxes), making the UI appear to "collapse".
  useEffect(() => {
    if (isOpen && project) {
      setStatus(project.status);
      setAssigneeId(project.assignee?.id || '');
      setTeamLeadId(project.teamLead?.id || '');
      setDeveloperIds(project.developers?.map((d) => d.id) || []);
      setWallpaper(project.wallpaper || 'default');
      setSelectedTeamId((project as any).teamId || '');
      setActiveTab('details');
      setUserSearch('');
      setDevSearch('');
      setProjectName(project.name || '');
      setClientName(project.client || '');
      setClientEmail(project.email || '');
      setClientPhone(project.phone || '');
      setProjectBudget(project.budget || 0);
      setProjectNotes(project.notes || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, project?.id]);

  // When a team is selected, auto-populate developers from the team
  const handleTeamSelect = (teamId: string) => {
    setSelectedTeamId(teamId);
    if (teamId) {
      const team = teams.find((t) => t.id === teamId);
      if (team) {
        const lead = team.members.find((m) => m.userId === team.leadUserId);
        if (lead && !teamLeadId) setTeamLeadId(lead.userId);
        const devIds = team.members
          .filter((m) => m.userId !== team.leadUserId)
          .map((m) => m.userId)
          .filter((id) => !developerIds.includes(id));
        setDeveloperIds((prev) => [...prev, ...devIds]);
      }
    }
  };

  if (!project) return null;

  const pmOptions = [
    { value: '', label: 'Unassigned' },
    ...users.map((u) => ({ value: u.id, label: u.name })),
  ];

  const teamOptions = [
    { value: '', label: 'No team' },
    ...teams.map((t) => ({ value: t.id, label: `${t.name} (${t.memberCount} members)` })),
  ];

  const statusOptions = [
    { value: 'BACKLOG', label: 'Backlog' },
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'IN_REVIEW', label: 'In Review' },
    { value: 'DONE', label: 'Done' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  const handleSaveDetails = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onUpdate({
        ...project,
        name: projectName.trim(),
        client: clientName.trim(),
        email: clientEmail.trim(),
        phone: clientPhone.trim(),
        budget: projectBudget,
        notes: projectNotes.trim(),
        status,
        assignee: users.find((u) => u.id === assigneeId) || null,
        teamLead: users.find((u) => u.id === teamLeadId) || null,
        developers: developerIds
          .map((dId) => users.find((u) => u.id === dId))
          .filter((u): u is User => !!u),
        wallpaper,
      });
    } catch {
      // Parent surfaces the error toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAssignments = async () => {
    if (isSaving) return;
    const assignee = users.find((u) => u.id === assigneeId) || null;
    const teamLead = users.find((u) => u.id === teamLeadId) || null;
    const developers = developerIds
      .map((dId) => users.find((u) => u.id === dId))
      .filter((u): u is User => !!u);

    setIsSaving(true);
    try {
      await onUpdate({
        ...project,
        name: projectName.trim(),
        client: clientName.trim(),
        email: clientEmail.trim(),
        phone: clientPhone.trim(),
        budget: projectBudget,
        notes: projectNotes.trim(),
        status,
        assignee,
        teamLead,
        developers,
        wallpaper,
      });
    } catch {
      // Parent surfaces the error toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveWallpaper = async (newWallpaper: string) => {
    setWallpaper(newWallpaper);
    setIsSaving(true);
    try {
      await onUpdate({
        ...project,
        name: projectName.trim(),
        client: clientName.trim(),
        email: clientEmail.trim(),
        phone: clientPhone.trim(),
        budget: projectBudget,
        notes: projectNotes.trim(),
        status,
        assignee: users.find((u) => u.id === assigneeId) || null,
        teamLead: users.find((u) => u.id === teamLeadId) || null,
        developers: developerIds
          .map((dId) => users.find((u) => u.id === dId))
          .filter((u): u is User => !!u),
        wallpaper: newWallpaper,
      });
      setActiveTab('details');
    } catch {
      // Parent surfaces the error toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveConfig = async (
    labels: ProjectLabel[],
    customFields: CustomFieldDef[],
  ) => {
    setIsSaving(true);
    try {
      await onUpdate({
        ...project,
        name: projectName.trim(),
        client: clientName.trim(),
        email: clientEmail.trim(),
        phone: clientPhone.trim(),
        budget: projectBudget,
        notes: projectNotes.trim(),
        status,
        assignee: users.find((u) => u.id === assigneeId) || null,
        teamLead: users.find((u) => u.id === teamLeadId) || null,
        developers: developerIds
          .map((dId) => users.find((u) => u.id === dId))
          .filter((u): u is User => !!u),
        wallpaper,
        labels,
        customFields,
      });
    } catch {
      // Parent surfaces the error toast
    } finally {
      setIsSaving(false);
    }
  };

  const getRoleIcon = (role?: string) => {
    const r = (role || '').toLowerCase();
    if (r.includes('admin')) return <Shield className="h-3 w-3 text-red-500" />;
    if (r.includes('manager') || r.includes('pm')) return <Briefcase className="h-3 w-3 text-blue-500" />;
    if (r.includes('lead')) return <Crown className="h-3 w-3 text-amber-500" />;
    if (r.includes('dev')) return <Code2 className="h-3 w-3 text-emerald-500" />;
    return null;
  };

  // Which users are assigned to this project in any role
  const assignedUserIds = new Set([
    ...(project.assignee ? [project.assignee.id] : []),
    ...(project.teamLead ? [project.teamLead.id] : []),
    ...(project.developers?.map((d) => d.id) || []),
  ]);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredDevsForAssign = users.filter(
    (u) =>
      u.name.toLowerCase().includes(devSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(devSearch.toLowerCase())
  );

  const tabs: { key: DrawerTab; label: string; icon: React.ReactNode }[] = [
    { key: 'details', label: 'General Info', icon: <Settings className="h-3.5 w-3.5" /> },
    { key: 'users', label: 'All Users', icon: <Users className="h-3.5 w-3.5" /> },
    { key: 'assign', label: 'Assign More', icon: <UserPlus className="h-3.5 w-3.5" /> },
    { key: 'wallpaper', label: 'Wallpaper', icon: <Palette className="h-3.5 w-3.5" /> },
    { key: 'config', label: 'Labels & Fields', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  ];

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={`${project.key}: Project Settings`} widthClass="sm:w-[52rem]">
      <div className="space-y-4 pb-6">
        {/* Project Hero Header */}
        <div className="bg-gradient-to-r from-primary/8 via-primary/4 to-transparent border border-primary/15 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1 min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-primary bg-primary/10 border border-primary/25 rounded-md px-2.5 py-1 uppercase tracking-widest">
                {project.key}
              </span>
              <h2 className="text-base font-bold text-slate-900 leading-snug mt-1.5 truncate">{project.name}</h2>
              <p className="text-xs text-slate-500 truncate">{project.client}</p>
            </div>
            {canDelete && (
              <button
                onClick={() => onDelete(project)}
                className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all shrink-0 ml-2 cursor-pointer"
                title="Delete project"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wide transition-all duration-200 cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-white text-primary shadow-sm border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* ─── TAB: GENERAL INFO ─── */}
        {activeTab === 'details' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Project Name *</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                placeholder="e.g. Website Redesign"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Client Name *</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                  placeholder="e.g. Acme Corp"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Budget ($) *</label>
                <input
                  type="number"
                  min={0}
                  value={projectBudget}
                  onChange={(e) => setProjectBudget(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                  placeholder="e.g. 5000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Client Email *</label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                  placeholder="client@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Client Phone</label>
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                  placeholder="e.g. +91 9876543210"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Notes / Description</label>
              <textarea
                value={projectNotes}
                onChange={(e) => setProjectNotes(e.target.value)}
                rows={4}
                placeholder="Outline project notes, client requirements, or special milestones..."
                className="block w-full rounded-md border border-slate-200 bg-white py-2 px-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>

            {canEdit && (
              <Button
                variant="primary"
                onClick={handleSaveDetails}
                isLoading={isSaving}
                className="w-full mt-2"
              >
                {isSaving ? 'Saving…' : 'Save Details'}
              </Button>
            )}
          </div>
        )}

        {/* ─── TAB: SEE ALL USERS ─── */}
        {activeTab === 'users' && (
          <div className="space-y-3">
            {/* Search input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search users by name or email…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                <div className="text-xl font-extrabold text-blue-600">{users.length}</div>
                <div className="text-[9px] font-bold text-blue-500 uppercase tracking-wider mt-0.5">Total</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                <div className="text-xl font-extrabold text-emerald-600">{assignedUserIds.size}</div>
                <div className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider mt-0.5">On Project</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <div className="text-xl font-extrabold text-slate-600">
                  {users.length - assignedUserIds.size}
                </div>
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Available</div>
              </div>
            </div>

            {/* User list */}
            <div className="space-y-2">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs italic">No users found</div>
              ) : (
                filteredUsers.map((u) => {
                  const isAssigned = assignedUserIds.has(u.id);
                  const isPM = project.assignee?.id === u.id;
                  const isLead = project.teamLead?.id === u.id;
                  const isDev = project.developers?.some((d) => d.id === u.id);

                  return (
                    <div
                      key={u.id}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        isAssigned
                          ? 'bg-primary/4 border-primary/15'
                          : 'bg-white border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <Avatar name={u.name} size="sm" />
                          {isAssigned && (
                            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 bg-emerald-400 border-2 border-white rounded-full" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800 truncate">{u.name}</span>
                            {getRoleIcon((u as any).role)}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Mail className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                            <span className="text-[10px] text-slate-500 truncate">{u.email}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-2 shrink-0 flex-wrap justify-end">
                        {isPM && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wide">
                            PM
                          </span>
                        )}
                        {isLead && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 uppercase tracking-wide">
                            Lead
                          </span>
                        )}
                        {isDev && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 uppercase tracking-wide">
                            Dev
                          </span>
                        )}
                        {!isAssigned && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wide">
                            Free
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ─── TAB: ASSIGN MORE ─── */}
        {activeTab === 'assign' && (
          <div className="space-y-4">
            {/* Leadership roles */}
            <div className="bg-slate-50/70 border border-slate-200/60 rounded-xl p-4 space-y-3">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Crown className="h-3 w-3 text-amber-500" />
                Leadership Roles
              </div>

              {teams.length > 0 && (
                <Select
                  label="Team"
                  value={selectedTeamId}
                  options={teamOptions}
                  onChange={(val) => handleTeamSelect(val)}
                  placeholder="Select a team"
                />
              )}

              <Select
                label="Project Manager (PM)"
                value={assigneeId}
                options={pmOptions}
                onChange={(val) => setAssigneeId(val)}
                placeholder="Select a Project Manager"
              />
              <Select
                label="Team Lead"
                value={teamLeadId}
                options={pmOptions}
                onChange={(val) => setTeamLeadId(val)}
                placeholder="Select a Team Lead"
              />
              <Select
                label="Project Status"
                value={status}
                options={statusOptions}
                onChange={(val) => setStatus(val as ProjectStatus)}
              />
            </div>

            {/* Developer assignment */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Code2 className="h-3 w-3 text-indigo-500" />
                  Developers
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-600">
                  {developerIds.length} assigned
                </span>
              </div>

              {/* Dev search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search developers…"
                  value={devSearch}
                  onChange={(e) => setDevSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                />
              </div>

              <div className="space-y-2">
                {filteredDevsForAssign.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs italic">No users found</div>
                ) : (
                  filteredDevsForAssign.map((u) => {
                    const isSelected = developerIds.includes(u.id);
                    const toggle = () =>
                      setDeveloperIds(
                        isSelected
                          ? developerIds.filter((did) => did !== u.id)
                          : [...developerIds, u.id],
                      );
                    return (
                      <div
                        key={u.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={toggle}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggle();
                          }
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                          isSelected
                            ? 'bg-primary/5 border-primary/25'
                            : 'bg-white border-slate-200/70 hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.name} size="sm" />
                          <div>
                            <span className="text-xs font-bold text-slate-800 block">{u.name}</span>
                            <span className="text-[10px] text-slate-500">{u.email}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                              Added
                            </span>
                          )}
                          <div
                            className={`h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 ${
                              isSelected
                                ? 'bg-primary border-primary'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 text-white stroke-[3]" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Save button */}
            {canEdit && (
              <Button
                variant="primary"
                onClick={handleSaveAssignments}
                isLoading={isSaving}
                className="w-full"
              >
                {isSaving ? 'Saving…' : 'Save Assignments'}
              </Button>
            )}
          </div>
        )}

        {/* ─── TAB: SET WALLPAPER ─── */}
        {activeTab === 'wallpaper' && (
          <div className="space-y-4">
            {/* Info banner */}
            <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 flex items-start gap-2.5">
              <Palette className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-700 leading-relaxed">
                Choose a wallpaper theme for this project's tracking page. The selected theme is saved instantly.
              </p>
            </div>

            {/* Current theme indicator */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Active theme:</span>
              <span className="text-xs font-bold text-primary">
                {wallpaperThemes.find((t) => t.key === wallpaper)?.label || 'Default'}
              </span>
              {isSaving && (
                <span className="text-[10px] text-slate-400 italic ml-auto animate-pulse">Applying…</span>
              )}
            </div>

            {/* Wallpaper grid */}
            <div className="grid grid-cols-3 gap-2.5">
              {wallpaperThemes.map((theme) => {
                const isSelected = wallpaper === theme.key;
                return (
                  <button
                    key={theme.key}
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveWallpaper(theme.key)}
                    className={`relative rounded-md overflow-hidden border-2 transition-all duration-150 text-left group shadow-none ${
                      isSelected
                        ? 'border-primary'
                        : 'border-slate-200 hover:border-primary/40'
                    } ${isSaving ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {/* Color / Image preview */}
                    <div className={`h-14 w-full ${theme.preview}`} />

                    {/* Label area */}
                    <div className="p-1.5 bg-white border-t border-slate-100">
                      <div className="text-[10px] font-bold text-slate-800 truncate" title={theme.label}>{theme.label}</div>
                      <div className="text-[8px] text-slate-500 truncate mt-0.5">{theme.desc}</div>
                    </div>

                    {/* Selected checkmark */}
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 h-4 w-4 bg-primary rounded flex items-center justify-center">
                        <Check className="h-2.5 w-2.5 text-white stroke-[3.5]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-semibold">
              <span>Created {formatDate(project.createdAt)}</span>
              <span>{project.key}</span>
            </div>
          </div>
        )}

        {activeTab === 'config' && (
          <ProjectConfigTab
            labels={project.labels ?? []}
            customFields={project.customFields ?? []}
            isSaving={isSaving}
            onSave={handleSaveConfig}
          />
        )}
      </div>
    </Drawer>
  );
};
