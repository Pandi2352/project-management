import React, { useState, useEffect, useMemo } from 'react';
import { Users as UsersIcon, Plus, Search, X, Pencil, Trash2, Loader2, AlertCircle, RefreshCw, Crown } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Avatar } from '../../components/common/Avatar';
import { Drawer } from '../../components/common/Drawer';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useTeams, useCreateTeam, useUpdateTeam, useDeleteTeam } from '../../hooks/useTeams';
import { useUsers } from '../../hooks/useUsers';
import { useRoles } from '../../hooks/useRoles';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Team, TeamMember } from '../../types/users';
import { formatDateTime } from '../../utils/format';

export const TeamsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const { data: teams, isLoading, isError, error, refetch, isFetching } = useTeams();
  const { data: usersData } = useUsers({ page: 1, limit: 200 });
  const { data: roles = [] } = useRoles();
  const createTeam = useCreateTeam();
  const updateTeam = useUpdateTeam();
  const deleteTeam = useDeleteTeam();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formMembers, setFormMembers] = useState<TeamMember[]>([]);
  const [formLeadId, setFormLeadId] = useState<string | null>(null);
  const [formNotes, setFormNotes] = useState('');
  const [formNotesColor, setFormNotesColor] = useState<'blue' | 'green' | 'amber' | 'red' | 'slate'>('blue');
  const [addingMember, setAddingMember] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const allUsers = usersData?.items ?? [];
  const canManage = hasPermission('team:create') || hasPermission('team:update');

  // Map userId -> global role label (read-only tag on each member)
  const roleNameByKey = useMemo(() => {
    const m: Record<string, string> = {};
    roles.forEach((r) => { m[r.key] = r.name; });
    return m;
  }, [roles]);
  const globalRoleOf = (userId: string) => {
    const u = allUsers.find((x) => x.id === userId);
    return u ? roleNameByKey[u.role] ?? u.role : '';
  };

  const filteredTeams = useMemo(() => {
    if (!teams) return [];
    if (!debouncedSearch) return teams;
    const q = debouncedSearch.toLowerCase();
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q),
    );
  }, [teams, debouncedSearch]);

  const openCreate = () => {
    setEditingTeam(null);
    setFormName('');
    setFormDesc('');
    setFormMembers([]);
    setFormLeadId(null);
    setFormNotes('');
    setFormNotesColor('blue');
    setAddingMember(false);
    setSelectedUserId('');
    setDrawerOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditingTeam(team);
    setFormName(team.name);
    setFormDesc(team.description);
    setFormMembers([...team.members]);
    setFormLeadId(team.leadUserId);
    setFormNotes(team.notes || '');
    const notesColor = team.notesColor;
    setFormNotesColor((notesColor === 'blue' || notesColor === 'green' || notesColor === 'amber' || notesColor === 'red' || notesColor === 'slate') ? notesColor : 'blue');
    setAddingMember(false);
    setSelectedUserId('');
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) { toast.error('Team name is required'); return; }
    try {
      const payload = {
        name: formName.trim(),
        description: formDesc.trim(),
        members: formMembers,
        leadUserId: formLeadId,
        notes: formNotes.trim(),
        notesColor: formNotesColor,
      };
      if (editingTeam) {
        await updateTeam.mutateAsync({ id: editingTeam.id, payload });
        toast.success('Team updated');
      } else {
        await createTeam.mutateAsync(payload);
        toast.success('Team created');
      }
      setDrawerOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Failed to ${editingTeam ? 'update' : 'create'} team`));
    }
  };

  const handleDelete = async () => {
    if (!deletingTeamId) return;
    try {
      await deleteTeam.mutateAsync(deletingTeamId);
      toast.success('Team deleted');
      setDeletingTeamId(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete team'));
    }
  };

  const addMember = () => {
    if (!selectedUserId) return;
    const user = allUsers.find((u) => u.id === selectedUserId);
    if (!user) return;
    if (formMembers.some((m) => m.userId === selectedUserId)) {
      toast.error('Member already added');
      return;
    }
    setFormMembers([...formMembers, { userId: user.id, name: user.name, email: user.email }]);
    setSelectedUserId('');
  };

  const removeMember = (userId: string) => {
    setFormMembers(formMembers.filter((m) => m.userId !== userId));
    if (formLeadId === userId) setFormLeadId(null); // demote if the lead is removed
  };

  const availableUsers = allUsers.filter((u) => !formMembers.some((m) => m.userId === u.id));
  const userSelectOptions = useMemo(
    () => availableUsers.map((u) => ({ value: u.id, label: u.name, avatarName: u.name })),
    [availableUsers],
  );

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-primary-glow/15 text-primary rounded-md p-2 border border-primary/25 flex items-center justify-center">
            <UsersIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Teams
              {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </h1>
            <p className="text-xs text-slate-500 font-semibold">{teams?.length ?? 0} teams</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-56">
            <Input
              placeholder="Search teams..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-slate-400" />}
              rightIcon={
                searchInput ? (
                  <button onClick={() => setSearchInput('')} className="text-slate-400 hover:text-slate-600 cursor-pointer pointer-events-auto">
                    <X className="h-4.5 w-4.5" />
                  </button>
                ) : undefined
              }
            />
          </div>
          {canManage && (
            <Button variant="primary" size="md" onClick={openCreate} icon={<Plus className="h-4 w-4" />} className="font-semibold tracking-wide shrink-0">
              Create Team
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm font-medium">Loading teams…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Could not load teams</h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5">{getApiErrorMessage(error)}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-4 w-4" />}>Retry</Button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Team Name</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Description & Notes</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Members</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Lead</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Created</th>
                  <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white/40">
                {filteredTeams.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                      {debouncedSearch ? 'No teams match your search.' : 'No teams yet. Create your first team to get started.'}
                    </td>
                  </tr>
                ) : (
                  filteredTeams.map((team) => {
                    const lead = team.members.find((m) => m.userId === team.leadUserId);
                    return (
                      <tr key={team.id} className="hover:bg-primary-glow/10 transition-colors duration-150">
                        <td className="px-6 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-md bg-cyan-100 flex items-center justify-center text-cyan-700 font-bold text-xs shrink-0">
                              {team.name.charAt(0).toUpperCase()}
                            </div>
                            <span>{team.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-xs max-w-xs">
                          <div className="space-y-1.5">
                            <div className="text-slate-600 font-medium truncate" title={team.description}>
                              {team.description || <span className="italic text-slate-300">No description</span>}
                            </div>
                            {team.notes && (
                              <div className={(() => {
                                const styleMap: Record<'blue' | 'green' | 'amber' | 'red' | 'slate', string> = {
                                  blue: 'bg-blue-50/70 border-blue-200/50 text-blue-800',
                                  green: 'bg-emerald-50/70 border-emerald-200/50 text-emerald-800',
                                  amber: 'bg-amber-50/70 border-amber-200/50 text-amber-800',
                                  red: 'bg-rose-50/70 border-rose-200/50 text-rose-800',
                                  slate: 'bg-slate-50/70 border-slate-200/50 text-slate-700',
                                };
                                const color = (team.notesColor || 'blue') as 'blue' | 'green' | 'amber' | 'red' | 'slate';
                                return `inline-flex items-center gap-1.5 px-2 py-0.5 rounded border ${styleMap[color]} font-semibold text-[10px] tracking-wide leading-relaxed max-w-full`;
                              })()}>
                                <span className={(() => {
                                  const bulletMap: Record<'blue' | 'green' | 'amber' | 'red' | 'slate', string> = {
                                    blue: 'bg-blue-400',
                                    green: 'bg-emerald-400',
                                    amber: 'bg-amber-400',
                                    red: 'bg-rose-400',
                                    slate: 'bg-slate-400',
                                  };
                                  const color = (team.notesColor || 'blue') as 'blue' | 'green' | 'amber' | 'red' | 'slate';
                                  return `h-1.2 w-1.2 rounded-full ${bulletMap[color]} shrink-0`;
                                })()} />
                                <span className="truncate max-w-[200px]" title={team.notes}>{team.notes}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          {team.memberCount === 0 ? (
                            <span className="text-xs text-slate-400 italic">No members</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="flex -space-x-2">
                                {team.members.slice(0, 4).map((m) => (
                                  <Avatar key={m.userId} name={m.name} size="xs" className="ring-2 ring-white" />
                                ))}
                              </div>
                              {team.memberCount > 4 && (
                                <span className="text-xs text-slate-500 font-semibold">+{team.memberCount - 4}</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          {lead ? (
                            <div className="flex items-center gap-2">
                              <Avatar name={lead.name} size="xs" />
                              <span className="text-slate-700 font-medium text-xs">{lead.name}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">—</span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500 text-xs whitespace-nowrap">{formatDateTime(team.createdAt)}</td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          {canManage && (
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => openEdit(team)}
                                title="Edit team"
                                className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-md transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setDeletingTeamId(team.id)}
                                title="Delete team"
                                className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingTeam ? 'Edit Team' : 'Create Team'}
        widthClass="max-w-lg"
      >
        <div className="space-y-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Team Name *</label>
            <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Alpha Squad" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Description</label>
            <textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="What does this team do?"
              rows={3}
              className="w-full px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Members ({formMembers.length})</label>
              {!addingMember && (
                <button
                  type="button"
                  onClick={() => setAddingMember(true)}
                  className="text-xs font-semibold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add Member
                </button>
              )}
            </div>

            {addingMember && (
              <div className="flex items-center gap-2 p-2 rounded-md bg-slate-50 border border-slate-200">
                <div className="flex-1 min-w-0">
                  <Select
                    value={selectedUserId}
                    options={userSelectOptions}
                    onChange={setSelectedUserId}
                    placeholder={availableUsers.length ? 'Select user…' : 'All users added'}
                  />
                </div>
                <button
                  type="button"
                  onClick={addMember}
                  disabled={!selectedUserId}
                  title="Add member"
                  className="px-3 py-2 rounded-md text-xs font-semibold bg-primary text-white hover:bg-primary-dark disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => { setAddingMember(false); setSelectedUserId(''); }}
                  title="Done"
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="space-y-1 max-h-56 overflow-y-auto mt-1">
              {formMembers.map((member) => {
                const isLead = formLeadId === member.userId;
                const gRole = globalRoleOf(member.userId);
                return (
                  <div key={member.userId} className="flex items-center gap-2 p-2 rounded-md hover:bg-slate-50 transition-colors group">
                    <Avatar name={member.name} size="xs" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate flex items-center gap-1.5">
                        {member.name}
                        {isLead && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1 py-0.5">
                            <Crown className="h-2.5 w-2.5" /> LEAD
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">{member.email}</p>
                    </div>
                    {/* Global role (read-only) */}
                    {gRole && (
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 shrink-0">
                        {gRole}
                      </span>
                    )}
                    {/* Set as lead */}
                    <button
                      type="button"
                      onClick={() => setFormLeadId(isLead ? null : member.userId)}
                      title={isLead ? 'Remove as lead' : 'Set as team lead'}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer shrink-0 ${isLead ? 'text-amber-500 hover:bg-amber-50' : 'text-slate-300 hover:text-amber-500 hover:bg-amber-50'}`}
                    >
                      <Crown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMember(member.userId)}
                      title="Remove member"
                      className="p-1.5 rounded-md text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              {formMembers.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">No members added yet</p>
              )}
            </div>
          </div>

          {/* Info Notes Section */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Team Info Notes</label>
            
            {/* Color selection buttons */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1">Highlight Color:</span>
              {(['blue', 'green', 'amber', 'red', 'slate'] as const).map((color) => {
                const colorBgMap = {
                  blue: 'bg-blue-500 ring-blue-200',
                  green: 'bg-emerald-500 ring-emerald-200',
                  amber: 'bg-amber-500 ring-amber-200',
                  red: 'bg-rose-500 ring-rose-200',
                  slate: 'bg-slate-500 ring-slate-200',
                };
                const isSelected = formNotesColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormNotesColor(color)}
                    className={`h-5 w-5 rounded-full ${colorBgMap[color]} cursor-pointer transition-all duration-150 ${
                      isSelected ? 'ring-4 scale-110 shadow-sm' : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    title={`Highlight in ${color}`}
                  />
                );
              })}
            </div>

            {/* Notes Text Area */}
            <textarea
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="e.g. Standup times, sprint board filters, Slack channel name, or core team agreements..."
              rows={4}
              className="w-full px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none"
            />

            {/* Live Preview */}
            {formNotes.trim() && (
              <div className="mt-2 text-xs select-none">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Live Preview</span>
                {(() => {
                  const styleMap: Record<'blue' | 'green' | 'amber' | 'red' | 'slate', string> = {
                    blue: 'bg-blue-50/70 border-blue-200/60 text-blue-800',
                    green: 'bg-emerald-50/70 border-emerald-200/60 text-emerald-800',
                    amber: 'bg-amber-50/70 border-amber-200/60 text-amber-855',
                    red: 'bg-rose-50/70 border-rose-200/60 text-rose-800',
                    slate: 'bg-slate-50/70 border-slate-200/60 text-slate-800',
                  };
                  const bulletMap: Record<'blue' | 'green' | 'amber' | 'red' | 'slate', string> = {
                    blue: 'bg-blue-500',
                    green: 'bg-emerald-500',
                    amber: 'bg-amber-500',
                    red: 'bg-rose-500',
                    slate: 'bg-slate-500',
                  };
                  return (
                    <div className={`p-3 rounded-lg border-2 border-dashed ${styleMap[formNotesColor]} flex gap-2 font-medium`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${bulletMap[formNotesColor]} mt-1.5 shrink-0`} />
                      <p className="leading-relaxed">{formNotes}</p>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-200">
            <Button
              variant="primary"
              onClick={handleSave}
              className="flex-1 justify-center"
              isLoading={createTeam.isPending || updateTeam.isPending}
            >
              {editingTeam ? 'Save Changes' : 'Create Team'}
            </Button>
            <Button variant="outline" onClick={() => setDrawerOpen(false)} className="flex-1 justify-center">
              Cancel
            </Button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        isOpen={deletingTeamId !== null}
        onCancel={() => setDeletingTeamId(null)}
        onConfirm={handleDelete}
        title="Delete Team"
        message="Are you sure you want to delete this team? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteTeam.isPending}
      />
    </div>
  );
};
