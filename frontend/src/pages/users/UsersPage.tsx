import React, { useEffect, useMemo, useState } from 'react';
import { Users as UsersIcon, Search, UserPlus, X, Trash2, Ban, CheckCircle2, AlertCircle, RefreshCw, Loader2, ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/apiClient';
import { useUsers, useUserStats, useUpdateUser, useSetUserStatus, useDeleteUser } from '../../hooks/useUsers';
import { useRoles } from '../../hooks/useRoles';
import { useCreateInvitation } from '../../hooks/useInvitations';
import type { AppUser, UserStatus } from '../../types/users';
import type { UserQuery } from '../../services/user.service';
import { formatDate } from '../../utils/format';
import { InviteUserDrawer } from './InviteUserDrawer';

const PAGE_SIZE = 10;
type StatusFilter = 'all' | 'ACTIVE' | 'INVITED' | 'DISABLED';

const statusBadgeColor = (status: UserStatus) => {
  switch (status) {
    case 'ACTIVE': return 'green';
    case 'INVITED': return 'amber';
    case 'DISABLED': return 'slate';
    default: return 'slate';
  }
};

export const UsersPage: React.FC = () => {
  const toast = useToast();
  const { user: currentUser, hasPermission } = useAuth();

  const canUpdate = hasPermission('user:update');
  const canDelete = hasPermission('user:delete');
  const canInvite = hasPermission('user:invite');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AppUser | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter, roleFilter]);

  const listQuery = useMemo<UserQuery>(() => {
    const q: UserQuery = { page, limit: PAGE_SIZE };
    if (debouncedSearch) q.search = debouncedSearch;
    if (statusFilter !== 'all') q.status = statusFilter;
    if (roleFilter) q.role = roleFilter;
    return q;
  }, [page, debouncedSearch, statusFilter, roleFilter]);

  const { data, isLoading, isError, error, refetch, isFetching } = useUsers(listQuery);
  const { data: stats } = useUserStats();
  const { data: roles = [] } = useRoles();
  const updateUser = useUpdateUser();
  const setUserStatus = useSetUserStatus();
  const deleteUser = useDeleteUser();
  const createInvite = useCreateInvitation();

  const users = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const roleNameMap = useMemo(() => {
    const m: Record<string, string> = {};
    roles.forEach((r) => { m[r.key] = r.name; });
    return m;
  }, [roles]);

  const roleOptions = useMemo(
    () => roles.map((r) => ({ value: r.key, label: r.name })),
    [roles],
  );

  const handleInvite = async (email: string, role: string, name: string) => {
    try {
      const res = await createInvite.mutateAsync({ email, role, name });
      toast.success(`Invite sent to ${email}`);
      // Dev convenience: surface the link (also logged on the server console).
      console.info('Invite link:', res.inviteUrl);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to send invite'));
      throw err;
    }
  };

  const handleRoleChange = async (u: AppUser, newRole: string) => {
    if (newRole === u.role) return;
    try {
      await updateUser.mutateAsync({ id: u.id, payload: { role: newRole } });
      toast.success(`${u.name}'s role updated`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update role'));
    }
  };

  const handleToggleStatus = async (u: AppUser) => {
    const next = u.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED';
    try {
      await setUserStatus.mutateAsync({ id: u.id, status: next });
      toast.success(`${u.name} ${next === 'ACTIVE' ? 'enabled' : 'disabled'}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status'));
    }
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    try {
      await deleteUser.mutateAsync(userToDelete.id);
      toast.success(`${userToDelete.name} deleted`);
      setUserToDelete(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete user'));
    }
  };

  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Header: title (left) + search / role filter / invite (right) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-slate-100 text-slate-600 rounded-md p-2 border border-slate-200 flex items-center justify-center">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Users
              {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </h1>
            <p className="text-xs text-slate-500 font-semibold">{stats?.total ?? total} members</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Input
              placeholder="Search by name or email…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-slate-400" />}
              rightIcon={searchInput ? (
                <button onClick={() => setSearchInput('')} className="text-slate-400 hover:text-slate-600 cursor-pointer pointer-events-auto">
                  <X className="h-4 w-4" />
                </button>
              ) : undefined}
            />
          </div>
          <div className="w-40 shrink-0">
            <Select
              value={roleFilter}
              options={[{ value: '', label: 'All Roles' }, ...roleOptions]}
              onChange={setRoleFilter}
              placeholder="All Roles"
            />
          </div>
          {canInvite && (
            <Button variant="primary" size="md" onClick={() => setIsInviteOpen(true)} icon={<UserPlus className="h-4 w-4" />} className="font-semibold shrink-0">
              Invite User
            </Button>
          )}
        </div>
      </div>

      {/* Stats — neutral count cards with a lightly-colored icon (click to filter) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([
          { key: 'all', label: 'Total Users', value: stats?.total ?? 0, Icon: UsersIcon, tint: 'bg-indigo-50 text-indigo-600' },
          { key: 'ACTIVE', label: 'Active', value: stats?.active ?? 0, Icon: CheckCircle2, tint: 'bg-emerald-50 text-emerald-600' },
          { key: 'INVITED', label: 'Invited', value: stats?.invited ?? 0, Icon: Mail, tint: 'bg-amber-50 text-amber-600' },
          { key: 'DISABLED', label: 'Disabled', value: stats?.disabled ?? 0, Icon: Ban, tint: 'bg-rose-50 text-rose-600' },
        ] as const).map((c) => {
          const active = statusFilter === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setStatusFilter(c.key as StatusFilter)}
              className={`flex items-center gap-3 text-left rounded-md border px-4 py-3 transition-colors cursor-pointer ${
                active ? 'border-primary bg-primary-glow/5' : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className={`h-9 w-9 rounded-md flex items-center justify-center shrink-0 ${c.tint}`}>
                <c.Icon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{c.label}</div>
                <div className={`text-2xl font-bold leading-tight ${active ? 'text-primary' : 'text-slate-900'}`}>{c.value}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm font-medium">Loading users…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Could not load users</h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5">{getApiErrorMessage(error)}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-4 w-4" />}>Retry</Button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-[40%]" />
              <col className="w-[22%]" />
              <col className="w-[13%]" />
              <col className="w-[13%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider select-none border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-bold text-left">User</th>
                <th className="px-4 py-3 font-bold text-left">Role</th>
                <th className="px-3 py-3 font-bold text-left">Status</th>
                <th className="px-3 py-3 font-bold text-left">Joined</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-slate-400">
                    <UsersIcon className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No users found.</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* User */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={u.name} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 flex items-center gap-2">
                              <span className="truncate">{u.name}</span>
                              {isSelf && <span className="text-[10px] font-bold text-primary bg-primary-glow/15 border border-primary/20 rounded px-1.5 py-0.5 shrink-0">You</span>}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-4 py-3">
                        {canUpdate && !isSelf ? (
                          <Select value={u.role} options={roleOptions} onChange={(val) => handleRoleChange(u, val)} />
                        ) : (
                          <Badge color="indigo">{roleNameMap[u.role] ?? u.role}</Badge>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-3 py-3">
                        <Badge color={statusBadgeColor(u.status)}>{u.status}</Badge>
                      </td>

                      {/* Joined */}
                      <td className="px-3 py-3 text-xs whitespace-nowrap">
                        <div className="text-slate-600 font-medium">{formatDate(u.createdAt)}</div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(u.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {canUpdate && !isSelf && u.status !== 'INVITED' && (
                            <button
                              onClick={() => handleToggleStatus(u)}
                              title={u.status === 'DISABLED' ? 'Enable user' : 'Disable user'}
                              className={`p-1.5 rounded-md transition-colors cursor-pointer focus:outline-none ${u.status === 'DISABLED' ? 'text-slate-400 hover:text-green-600 hover:bg-green-50' : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'}`}
                            >
                              {u.status === 'DISABLED' ? <CheckCircle2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                            </button>
                          )}
                          {canDelete && !isSelf && (
                            <button
                              onClick={() => setUserToDelete(u)}
                              title="Delete user"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus:outline-none"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                          {(isSelf || (!canUpdate && !canDelete)) && <span className="text-slate-300">—</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 bg-slate-50/60">
              <p className="text-xs text-slate-500 font-medium">
                Showing <span className="font-bold text-slate-700">{rangeStart}–{rangeEnd}</span> of <span className="font-bold text-slate-700">{total}</span> users
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isFetching} className="flex items-center gap-1 text-xs">
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <span className="text-xs font-semibold text-slate-600 px-1">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages || isFetching} className="flex items-center gap-1 text-xs">
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <InviteUserDrawer
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        roles={roles}
        onSubmit={handleInvite}
      />

      <ConfirmDialog
        isOpen={!!userToDelete}
        title="Delete user?"
        message={
          <>
            Are you sure you want to delete{' '}
            <span className="font-bold text-slate-800">{userToDelete?.name}</span>{' '}
            (<span className="font-mono">{userToDelete?.email}</span>)? This action cannot be undone.
          </>
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteUser.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setUserToDelete(null)}
      />
    </div>
  );
};
