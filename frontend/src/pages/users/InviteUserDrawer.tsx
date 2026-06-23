import React, { useState } from 'react';
import { Drawer } from '../../components/common/Drawer';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import type { Role } from '../../types/users';

interface InviteUserDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  roles: Role[];
  onSubmit: (email: string, role: string, name: string) => Promise<void>;
}

export const InviteUserDrawer: React.FC<InviteUserDrawerProps> = ({
  isOpen,
  onClose,
  roles,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; role?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Don't allow inviting Super Admins from the UI.
  const roleOptions = roles
    .filter((r) => r.key !== 'SUPER_ADMIN')
    .map((r) => ({ value: r.key, label: r.name }));

  const validate = () => {
    const next: { name?: string; email?: string; role?: string } = {};
    if (!name.trim()) next.name = 'Full name is required';
    if (!email.trim()) next.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) next.email = 'Enter a valid email';
    if (!role) next.role = 'Select a role';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;
    setIsSubmitting(true);
    try {
      await onSubmit(email.trim(), role, name.trim());
      setName('');
      setEmail('');
      setRole('');
      setErrors({});
      onClose();
    } catch {
      // parent shows the error toast; keep the drawer open
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="Invite a user" widthClass="sm:w-[26rem]">
      <form onSubmit={handleSubmit} className="space-y-6">
        <p className="text-sm text-slate-500 leading-relaxed">
          We'll send an invite link to this email. The person sets their own
          password and joins with the role you pick.
        </p>

        <Input
          label="Full name"
          placeholder="Jane Doe"
          value={name}
          onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: undefined })); }}
          error={errors.name}
          required
          autoFocus
        />

        <Input
          label="Email address"
          type="email"
          placeholder="new.user@company.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: undefined })); }}
          error={errors.email}
          required
        />

        <div>
          <Select
            label="Role"
            value={role}
            options={roleOptions}
            onChange={(val) => { setRole(val); setErrors((p) => ({ ...p, role: undefined })); }}
            placeholder="Select a role"
          />
          {errors.role && <p className="mt-1 text-xs text-red-600">{errors.role}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button variant="ghost" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send Invite'}
          </Button>
        </div>
      </form>
    </Drawer>
  );
};
