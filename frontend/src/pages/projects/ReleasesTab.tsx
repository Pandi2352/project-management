import React, { useMemo, useState } from 'react';
import {
  Plus, Trash2, Edit2, Loader2, Archive, Rocket, RefreshCw, Layers
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useReleases } from '../../hooks/useReleases';
import { useTasks } from '../../hooks/useTracking';
import { formatDate } from '../../utils/format';
import type { Release } from '../../services/release.service';

interface ReleasesTabProps {
  projectId: string;
  canUpdate: boolean;
}

export const ReleasesTab: React.FC<ReleasesTabProps> = ({ projectId, canUpdate }) => {
  const toast = useToast();
  const { data: releases = [], isLoading: releasesLoading, createRelease, updateRelease, deleteRelease } = useReleases(projectId);
  const { data: tasks = [], isLoading: tasksLoading } = useTasks(projectId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<Release | null>(null);
  
  // Form fields
  const [versionName, setVersionName] = useState('');
  const [versionDesc, setVersionDesc] = useState('');
  const [versionStatus, setVersionStatus] = useState<'UNRELEASED' | 'RELEASED' | 'ARCHIVED'>('UNRELEASED');
  const [startDate, setStartDate] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  
  // Delete confirm
  const [releaseToDeleteId, setReleaseToDeleteId] = useState<string | null>(null);

  const unreleasedList = useMemo(() => releases.filter(r => r.status === 'UNRELEASED'), [releases]);
  const releasedList = useMemo(() => releases.filter(r => r.status === 'RELEASED'), [releases]);
  const archivedList = useMemo(() => releases.filter(r => r.status === 'ARCHIVED'), [releases]);

  const handleOpenCreate = () => {
    setEditingRelease(null);
    setVersionName('');
    setVersionDesc('');
    setVersionStatus('UNRELEASED');
    setStartDate('');
    setReleaseDate('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (release: Release) => {
    setEditingRelease(release);
    setVersionName(release.name);
    setVersionDesc(release.description || '');
    setVersionStatus(release.status);
    setStartDate(release.startDate ? new Date(release.startDate).toISOString().split('T')[0] : '');
    setReleaseDate(release.releaseDate ? new Date(release.releaseDate).toISOString().split('T')[0] : '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionName.trim()) {
      toast.error('Version name is required');
      return;
    }

    const payload = {
      name: versionName.trim(),
      description: versionDesc.trim(),
      status: versionStatus,
      projectId,
      startDate: startDate || null,
      releaseDate: releaseDate || null,
    };

    try {
      if (editingRelease) {
        await updateRelease.mutateAsync({ id: editingRelease.id, payload });
        toast.success('Version updated successfully');
      } else {
        await createRelease.mutateAsync(payload);
        toast.success('Version created successfully');
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Failed to save version');
    }
  };

  const handleRelease = async (release: Release) => {
    try {
      await updateRelease.mutateAsync({
        id: release.id,
        payload: {
          status: 'RELEASED',
          releaseDate: new Date().toISOString()
        }
      });
      toast.success(`${release.name} has been released! 🚀`);
    } catch (err) {
      toast.error('Failed to release version');
    }
  };

  const handleArchive = async (release: Release) => {
    try {
      await updateRelease.mutateAsync({
        id: release.id,
        payload: { status: 'ARCHIVED' }
      });
      toast.success(`${release.name} archived`);
    } catch (err) {
      toast.error('Failed to archive version');
    }
  };

  const handleUnrelease = async (release: Release) => {
    try {
      await updateRelease.mutateAsync({
        id: release.id,
        payload: { status: 'UNRELEASED' }
      });
      toast.success(`${release.name} unreleased`);
    } catch (err) {
      toast.error('Failed to unrelease version');
    }
  };

  const handleDelete = async () => {
    if (!releaseToDeleteId) return;
    try {
      await deleteRelease.mutateAsync(releaseToDeleteId);
      toast.success('Version deleted successfully');
      setReleaseToDeleteId(null);
    } catch (err) {
      toast.error('Failed to delete version');
    }
  };

  const renderReleaseCard = (release: Release) => {
    // Calculate progress
    const releaseTasks = tasks.filter(t => t.releaseId === release.id || t.releaseId?.id === release.id);
    const totalCount = releaseTasks.length;
    const doneCount = releaseTasks.filter(t => t.status === 'DONE').length;
    const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    return (
      <div key={release.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-350 transition-all space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-2 truncate">
              <Layers className="h-4.5 w-4.5 text-indigo-500 shrink-0" />
              {release.name}
            </h4>
            {release.description && (
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{release.description}</p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {canUpdate && (
              <>
                <button
                  onClick={() => handleOpenEdit(release)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-50 transition cursor-pointer"
                  title="Edit Version"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setReleaseToDeleteId(release.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                  title="Delete Version"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-2 border-t border-b border-slate-50 py-2.5 text-[11px] text-slate-500">
          <div>
            <span className="font-semibold block text-slate-400 uppercase tracking-wider text-[9px]">Start Date</span>
            {release.startDate ? formatDate(release.startDate) : <span className="text-slate-300 italic font-normal">—</span>}
          </div>
          <div>
            <span className="font-semibold block text-slate-400 uppercase tracking-wider text-[9px]">Release Date</span>
            {release.releaseDate ? formatDate(release.releaseDate) : <span className="text-slate-300 italic font-normal">—</span>}
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-500">Tasks Completed</span>
            <span className="font-extrabold text-slate-800">{doneCount}/{totalCount} ({progressPercent}%)</span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${progressPercent >= 100 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-indigo-400 to-indigo-600'}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Action Buttons based on status */}
        {canUpdate && (
          <div className="flex items-center gap-2 pt-2">
            {release.status === 'UNRELEASED' && (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Rocket className="h-3 w-3" />}
                  onClick={() => handleRelease(release)}
                >
                  Release
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Archive className="h-3 w-3" />}
                  onClick={() => handleArchive(release)}
                >
                  Archive
                </Button>
              </>
            )}
            {release.status === 'RELEASED' && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw className="h-3 w-3" />}
                  onClick={() => handleUnrelease(release)}
                >
                  Unrelease
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Archive className="h-3 w-3" />}
                  onClick={() => handleArchive(release)}
                >
                  Archive
                </Button>
              </>
            )}
            {release.status === 'ARCHIVED' && (
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw className="h-3 w-3" />}
                onClick={() => handleUnrelease(release)}
              >
                Restore to Active
              </Button>
            )}
          </div>
        )}
      </div>
    );
  };

  if (releasesLoading || tasksLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Releases Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Rocket className="h-4.5 w-4.5 text-indigo-500" />
            Release Management
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage project release versions, assign task targets, and display milestone dates on the Gantt timeline.
          </p>
        </div>
        {canUpdate && (
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={handleOpenCreate}
          >
            Create Version
          </Button>
        )}
      </div>

      {/* Grid of statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Unreleased column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-blue-500" /> Unreleased ({unreleasedList.length})
            </span>
          </div>
          <div className="space-y-3.5">
            {unreleasedList.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/40 border border-slate-200 border-dashed rounded-xl text-xs text-slate-400">
                No unreleased versions.
              </div>
            ) : (
              unreleasedList.map(renderReleaseCard)
            )}
          </div>
        </div>

        {/* Released column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Rocket className="h-4 w-4 text-emerald-500" /> Released ({releasedList.length})
            </span>
          </div>
          <div className="space-y-3.5">
            {releasedList.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/40 border border-slate-200 border-dashed rounded-xl text-xs text-slate-400">
                No released versions.
              </div>
            ) : (
              releasedList.map(renderReleaseCard)
            )}
          </div>
        </div>

        {/* Archived column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Archive className="h-4 w-4 text-slate-400" /> Archived ({archivedList.length})
            </span>
          </div>
          <div className="space-y-3.5">
            {archivedList.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/40 border border-slate-200 border-dashed rounded-xl text-xs text-slate-400">
                No archived versions.
              </div>
            ) : (
              archivedList.map(renderReleaseCard)
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRelease ? 'Edit Version' : 'Create New Version'}
        size="sm"
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)} type="button">Cancel</Button>
            <Button variant="primary" onClick={handleSave} type="submit">
              {editingRelease ? 'Save Changes' : 'Create Version'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Version Name *"
            placeholder="e.g. v1.0.0, Release-B"
            value={versionName}
            onChange={(e) => setVersionName(e.target.value)}
            required
            autoFocus
          />
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
              Description
            </label>
            <textarea
              value={versionDesc}
              onChange={(e) => setVersionDesc(e.target.value)}
              rows={3}
              placeholder="What is included in this release version..."
              className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="Release Date"
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Version Dialog */}
      <ConfirmDialog
        isOpen={!!releaseToDeleteId}
        title="Delete version?"
        message="Are you sure you want to delete this version? Associated tasks will lose their release link."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setReleaseToDeleteId(null)}
      />
    </div>
  );
};
