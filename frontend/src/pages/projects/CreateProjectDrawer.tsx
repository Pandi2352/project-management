import React, { useState } from 'react';
import { Drawer } from '../../components/common/Drawer';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import type { ProjectPayload } from '../../services/project.service';
import type { ProjectStatus, User } from '../../types/projects';
import type { Team } from '../../types/users';

interface CreateProjectDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newProjectData: ProjectPayload) => Promise<void>;
  users: User[];
  teams?: Team[];
}

export const CreateProjectDrawer: React.FC<CreateProjectDrawerProps> = ({
  isOpen,
  onClose,
  onSubmit,
  users,
  teams = [],
}) => {
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('TODO');
  const [assigneeId, setAssigneeId] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [budget, setBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Clear a field's error as soon as the user edits it (live validation feedback)
  const clearError = (field: string) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const statusOptions = [
    { value: 'BACKLOG', label: 'Backlog' },
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'IN_REVIEW', label: 'In Review' },
    { value: 'DONE', label: 'Done' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  const pmOptions = [
    { value: '', label: 'Unassigned' },
    ...users.map((u) => ({ value: u.id, label: u.name, avatarName: u.name })),
  ];

  const teamOptions = [
    { value: '', label: 'No team' },
    ...teams.map((t) => ({ value: t.id, label: `${t.name} (${t.memberCount} members)` })),
  ];

  const handleTeamSelect = (teamId: string) => {
    setSelectedTeamId(teamId);
    if (teamId) {
      const team = teams.find((t) => t.id === teamId);
      if (team) {
        const lead = team.members.find((m) => m.userId === team.leadUserId);
        if (lead && !assigneeId) setAssigneeId(lead.userId);
      }
    }
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Project Name is required';
    if (!client.trim()) nextErrors.client = 'Client company name is required';
    if (!email.trim()) {
      nextErrors.email = 'Client email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = 'Email address is invalid';
    }
    if (!budget.trim() || isNaN(Number(budget)) || Number(budget) < 0) {
      nextErrors.budget = 'Please enter a valid positive budget amount';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resetForm = () => {
    setName('');
    setClient('');
    setEmail('');
    setPhone('');
    setStatus('TODO');
    setAssigneeId('');
    setBudget('');
    setNotes('');
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    const assignee = users.find((u) => u.id === assigneeId) || null;

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        client: client.trim(),
        email: email.trim(),
        phone: phone.trim(),
        status,
        assignee,
        budget: Number(budget),
        notes: notes.trim(),
      });
      // Only reset + close on success (parent rethrows on failure)
      resetForm();
      onClose();
    } catch {
      // Error toast is shown by the parent; keep the drawer open for retry.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Create New Project">
      <form onSubmit={handleSubmit} className="space-y-6 pb-6">
        {/* Section 1: Project Identity */}
        <div className="bg-slate-50/50 border border-slate-200/40 rounded-lg p-4 space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-2">
            Project Identity
          </h3>
          <Input
            label="Project Name"
            placeholder="e.g., Cloud Migration Phase 2"
            value={name}
            onChange={(e) => { setName(e.target.value); clearError('name'); }}
            error={errors.name}
            required
          />
          <Select
            label="Initial Status"
            value={status}
            options={statusOptions}
            onChange={(val) => setStatus(val as ProjectStatus)}
          />
        </div>

        {/* Section 2: Client Profile */}
        <div className="bg-slate-50/50 border border-slate-200/40 rounded-lg p-4 space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-2">
            Client Profile
          </h3>
          <Input
            label="Client / Company"
            placeholder="e.g., Zenith Global Solutions"
            value={client}
            onChange={(e) => { setClient(e.target.value); clearError('client'); }}
            error={errors.client}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Client Email"
              placeholder="e.g., client@domain.com"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearError('email'); }}
              error={errors.email}
              required
            />
            <Input
              label="Client Phone"
              placeholder="e.g., +1 (555) 019-2834"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        {/* Section 3: Execution & Budget */}
        <div className="bg-slate-50/50 border border-slate-200/40 rounded-lg p-4 space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-2">
            Execution & Budget
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Project Budget (USD)"
              placeholder="e.g., 75000"
              type="number"
              value={budget}
              onChange={(e) => { setBudget(e.target.value); clearError('budget'); }}
              error={errors.budget}
              required
            />
            <Select
              label="Project Manager (PM)"
              value={assigneeId}
              options={pmOptions}
              onChange={(val) => setAssigneeId(val)}
              placeholder="Unassigned"
            />
          </div>
          {teams.length > 0 && (
            <Select
              label="Assign Team"
              value={selectedTeamId}
              options={teamOptions}
              onChange={(val) => handleTeamSelect(val)}
              placeholder="Select a team"
            />
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
              Project Description / Notes
            </label>
            <textarea
              rows={4}
              placeholder="Add brief details about the project requirements..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button variant="ghost" onClick={onClose} type="button" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Drawer>
  );
};
