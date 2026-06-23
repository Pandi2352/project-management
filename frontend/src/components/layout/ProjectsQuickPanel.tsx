import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Search, FolderKanban, Loader2, ArrowUpRight } from 'lucide-react';
import { useProjects } from '../../hooks/useProjects';
import { Badge } from '../common/Badge';
import type { ProjectStatus } from '../../types/projects';

interface ProjectsQuickPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const statusColor = (status: ProjectStatus) => {
  switch (status) {
    case 'BACKLOG': return 'slate';
    case 'TODO': return 'blue';
    case 'IN_PROGRESS': return 'amber';
    case 'IN_REVIEW': return 'fuchsia';
    case 'DONE': return 'indigo';
    case 'CANCELLED': return 'red';
    default: return 'slate';
  }
};

/**
 * Right-hand slide-over giving quick access to projects from anywhere in the
 * app. Open via the navbar button or the Ctrl/Cmd+J shortcut. Selecting a
 * project navigates to the Projects page and opens its detail drawer.
 */
export const ProjectsQuickPanel: React.FC<ProjectsQuickPanelProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  // Pull a generous page for quick access; search is applied client-side below.
  const { data, isLoading } = useProjects({ page: 1, limit: 100 });
  const projects = data?.items ?? [];
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q),
    );
  }, [projects, query]);

  const open = (id: string) => {
    navigate(`/projects?open=${id}`);
    onClose();
  };

  return (
    <div className={`fixed inset-x-0 bottom-0 top-14 z-30 ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-slate-900/25 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`absolute inset-y-0 right-0 w-80 sm:w-96 max-w-full bg-white border-l border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary-glow/15 text-primary rounded-md p-1.5 border border-primary/25">
              <FolderKanban className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800 tracking-tight">Projects</h2>
              <p className="text-[10px] text-slate-400 font-semibold">{projects.length} total</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-full transition-colors cursor-pointer" aria-label="Close panel">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-slate-100">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="h-4 w-4" />
            </div>
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to a project…"
              className="w-full text-sm rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 italic">No projects match “{query}”.</div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((project) => (
                <li key={project.id}>
                  <button
                    onClick={() => open(project.id)}
                    className="w-full text-left rounded-md border border-transparent hover:border-slate-200 hover:bg-slate-50 px-3 py-2.5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-primary bg-primary-glow/10 border border-primary/20 rounded px-1.5 py-0.5">{project.key}</span>
                      <span className="flex items-center gap-1.5">
                        <Badge color={statusColor(project.status)}>{project.status}</Badge>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-primary transition-colors" />
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1.5 line-clamp-1 group-hover:text-primary transition-colors">{project.name}</p>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5 line-clamp-1">{project.client}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2.5 border-t border-slate-100 text-[10px] text-slate-400 font-semibold flex items-center justify-between">
          <span>Quick access</span>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 font-mono">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 font-mono">J</kbd>
          </span>
        </div>
      </div>
    </div>
  );
};
