import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, KeyRound, AlertCircle } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { authService } from '../../services/auth.service';
import { getApiErrorMessage } from '../../services/apiClient';
import { useToast } from '../../components/common/toast/ToastContext';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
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
      await authService.resetPassword(token, password);
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not reset password'));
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Set a new password</h1>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          {!token ? (
            <div className="flex flex-col items-center text-center py-4">
              <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
                <AlertCircle className="h-7 w-7" />
              </div>
              <p className="text-sm text-slate-500 mb-5">This reset link is missing its token.</p>
              <Link to="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
                Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="New password"
                type="password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: '' })); }}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                autoFocus
              />
              <Input
                label="Confirm password"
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
                icon={!isSubmitting ? <KeyRound className="h-4 w-4" /> : undefined}
                className="w-full justify-center"
              >
                {isSubmitting ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
