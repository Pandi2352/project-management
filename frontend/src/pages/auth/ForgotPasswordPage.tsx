import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, MailCheck, ShieldCheck, Zap, Users } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { authService } from '../../services/auth.service';
import { getApiErrorMessage } from '../../services/apiClient';
import { useToast } from '../../components/common/toast/ToastContext';

export const ForgotPasswordPage: React.FC = () => {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid email');
      return;
    }
    setIsSubmitting(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not send reset link'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-indigo-900 text-white p-12 flex-col justify-between">
        <div className="absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-white/8 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-[32rem] w-[32rem] rounded-full bg-indigo-950/20 blur-3xl" />
        <div className="absolute top-1/3 right-8 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute bottom-1/4 left-1/3 h-4 w-4 rounded-full bg-white/20" />
        <div className="absolute top-1/4 right-1/4 h-2 w-2 rounded-full bg-white/30" />
        <div className="absolute bottom-1/3 right-1/5 h-3 w-3 rounded-full bg-white/15" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm font-black text-sm tracking-tight shadow-lg shadow-black/10">
            IQ
          </div>
          <span className="text-base font-bold tracking-tight opacity-90">SprintIQ</span>
        </div>

        <div className="relative space-y-7 max-w-sm">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Forgot your{' '}
              <span className="text-white/70">password?</span>
            </h2>
            <p className="text-sm text-white/60 leading-relaxed">
              No worries — we'll help you get back in.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: Zap, text: 'Track projects, sprints and tasks in one place' },
              { icon: Users, text: 'Role-based access for your whole team' },
              { icon: ShieldCheck, text: 'Secure, invite-only workspace' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3.5 group">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 group-hover:bg-white/15 transition-colors shrink-0">
                  <Icon className="h-4 w-4 text-white/80" />
                </span>
                <span className="text-sm text-white/75 group-hover:text-white/90 transition-colors">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between">
          <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} SprintIQ. All rights reserved.</p>
          <div className="flex gap-3 text-xs text-white/30">
            <span className="hover:text-white/50 transition-colors cursor-pointer">Privacy</span>
            <span className="hover:text-white/50 transition-colors cursor-pointer">Terms</span>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-sm">
          {/* Mobile brand */}
          <div className="flex flex-col items-center mb-10 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-700 text-white font-black text-lg mb-3 shadow-lg shadow-primary/25">
              IQ
            </div>
            <p className="text-xl font-bold text-slate-900 tracking-tight">SprintIQ</p>
          </div>

          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reset your password</h1>
            <p className="text-sm text-slate-500 mt-1.5">Enter your email and we'll send you a reset link.</p>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-xl p-6 shadow-sm shadow-slate-200/50">
            {sent ? (
              <div className="flex flex-col items-center text-center py-4">
                <div className="bg-emerald-50 text-emerald-500 p-3 rounded-full mb-4 border border-emerald-100">
                  <MailCheck className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-800 mb-1">Check your email</h3>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  If an account exists for <span className="font-semibold text-slate-700">{email}</span>, a reset link is on its way.
                </p>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-primary hover:text-primary-dark inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4.5">
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  error={error}
                  leftIcon={<Mail className="h-4 w-4" />}
                  autoComplete="email"
                  autoFocus
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  className="w-full justify-center"
                >
                  {isSubmitting ? 'Sending…' : 'Send reset link'}
                </Button>

                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-500 hover:text-slate-700 inline-flex items-center justify-center gap-1.5 w-full transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to login
                </Link>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
