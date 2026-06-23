import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus, Mail, Lock, User as UserIcon, Loader2, AlertCircle } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { authService } from '../../services/auth.service';
import { useToast } from '../../components/common/toast/ToastContext';
import { getApiErrorMessage } from '../../services/apiClient';

export const AcceptInvitePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();
  const toast = useToast();

  const [verifying, setVerifying] = useState(true);
  const [invite, setInvite] = useState<{ email: string; role: string } | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setVerifyError('No invite token provided.');
      setVerifying(false);
      return;
    }
    authService
      .verifyInvite(token)
      .then((res) => {
        setInvite({ email: res.email, role: res.role });
        if (res.name) setName(res.name); // prefill the name the admin entered
      })
      .catch((err) => setVerifyError(getApiErrorMessage(err, 'Invalid invite')))
      .finally(() => setVerifying(false));
  }, [token]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Name is required';
    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    if (confirm !== password) next.confirm = 'Passwords do not match';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;
    setIsSubmitting(true);
    try {
      await authService.acceptInvite({ token, name: name.trim(), password });
      toast.success('Account created! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not accept invite'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white font-black text-lg mb-3">
            IQ
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Accept your invite</h1>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          {verifying ? (
            <div className="flex flex-col items-center py-10 text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin mb-3" />
              <p className="text-sm font-medium">Validating your invite…</p>
            </div>
          ) : verifyError ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
                <AlertCircle className="h-7 w-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">Invite not valid</h3>
              <p className="text-sm text-slate-500 mb-5">{verifyError}</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                Go to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between rounded-md bg-slate-50 border border-slate-200/60 px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                  <Mail className="h-4 w-4 text-slate-400" />
                  {invite?.email}
                </span>
                <Badge color="indigo">{invite?.role}</Badge>
              </div>

              <Input
                label="Full Name"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: '' })); }}
                error={errors.name}
                leftIcon={<UserIcon className="h-4 w-4" />}
                autoFocus
              />
              <Input
                label="Password"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: '' })); }}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
              />
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setErrors((p) => ({ ...p, confirm: '' })); }}
                error={errors.confirm}
                leftIcon={<Lock className="h-4 w-4" />}
              />

              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                icon={!isSubmitting ? <UserPlus className="h-4 w-4" /> : undefined}
                className="w-full justify-center"
              >
                {isSubmitting ? 'Creating account…' : 'Create Account'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
