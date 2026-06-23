import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { LogIn, Mail, Lock, Eye, EyeOff, ShieldCheck, Zap, Users, Sparkles } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/toast/ToastContext';
import { getApiErrorMessage } from '../../services/apiClient';

export const LoginPage: React.FC = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState(() => localStorage.getItem('sprintiq_remembered_email') ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => !!localStorage.getItem('sprintiq_remembered_email'));
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDemo, setShowDemo] = useState(false);

  useEffect(() => {
    if (remember && email) {
      localStorage.setItem('sprintiq_remembered_email', email);
    } else {
      localStorage.removeItem('sprintiq_remembered_email');
    }
  }, [remember, email]);

  if (user) {
    const from = (location.state as { from?: string })?.from ?? '/projects';
    return <Navigate to={from} replace />;
  }

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) next.email = 'Enter a valid email';
    if (!password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back!');
      const from = (location.state as { from?: string })?.from ?? '/projects';
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Login failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = () => {
    setEmail('admin@sprintiq.com');
    setPassword('Admin@123');
    setShowDemo(false);
    toast.info('Demo credentials filled');
  };

  const fillDemoUser = () => {
    setEmail('user1@gmail.com');
    setPassword('Test@123');
    setShowDemo(false);
    toast.info('Demo credentials filled');
  };

  return (
    <div className="min-h-screen w-screen flex bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-indigo-900 text-white p-12 flex-col justify-between">
        {/* Decorative elements */}
        <div className="absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-white/8 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-[32rem] w-[32rem] rounded-full bg-indigo-950/20 blur-3xl" />
        <div className="absolute top-1/3 right-8 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
        <div className="absolute bottom-1/4 left-1/3 h-4 w-4 rounded-full bg-white/20" />
        <div className="absolute top-1/4 right-1/4 h-2 w-2 rounded-full bg-white/30" />
        <div className="absolute bottom-1/3 right-1/5 h-3 w-3 rounded-full bg-white/15" />

        {/* Subtle grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }}
        />

        {/* Brand */}
        <div className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm font-black text-sm tracking-tight shadow-lg shadow-black/10">
            IQ
          </div>
          <span className="text-base font-bold tracking-tight opacity-90">SprintIQ</span>
        </div>

        {/* Hero text */}
        <div className="relative space-y-7 max-w-sm">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Plan sprints,{' '}
              <span className="text-white/70">ship faster,</span>
              <br />
              <span className="text-white/70">stay in sync.</span>
            </h2>
            <p className="text-sm text-white/60 leading-relaxed">
              The project management platform built for teams that ship.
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

        {/* Footer */}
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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome back</h1>
            <p className="text-sm text-slate-500 mt-1.5">Sign in to continue to your workspace.</p>
          </div>

          {/* Card wrapper */}
          <div className="bg-white border border-slate-200/70 rounded-xl p-6 shadow-sm shadow-slate-200/50">
            <form onSubmit={handleSubmit} className="space-y-4.5">
              <Input
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: undefined })); }}
                error={errors.email}
                leftIcon={<Mail className="h-4 w-4" />}
                autoFocus
                autoComplete="email"
              />

              <div>
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })); }}
                  error={errors.password}
                  leftIcon={<Lock className="h-4 w-4" />}
                  autoComplete="current-password"
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer pointer-events-auto focus:outline-none transition-colors"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />
                <div className="flex items-center justify-between mt-2.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none group">
                    <div
                      onClick={() => setRemember((s) => !s)}
                      className={`h-4 w-4 rounded border-2 flex items-center justify-center transition-all duration-150 shrink-0 ${
                        remember
                          ? 'bg-primary border-primary'
                          : 'border-slate-300 group-hover:border-slate-400'
                      }`}
                    >
                      {remember && (
                        <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                        </svg>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="sr-only"
                    />
                    <span className="text-xs font-medium text-slate-500 group-hover:text-slate-700 transition-colors">Remember me</span>
                  </label>
                  <Link to="/forgot-password" className="text-xs font-semibold text-primary hover:text-primary-dark transition-colors">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                icon={!isSubmitting ? <LogIn className="h-4 w-4" /> : undefined}
                className="w-full justify-center"
              >
                {isSubmitting ? 'Signing in…' : 'Sign In'}
              </Button>
            </form>

            {/* Demo credentials toggle */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemo((s) => !s)}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Demo credentials
              </button>
              {showDemo && (
                <div className="mt-3 grid grid-cols-2 gap-2 animate-in fade-in duration-200">
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5 hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-700">Admin</span>
                    <span className="text-[10px] text-slate-400 font-mono leading-tight text-center">admin@sprintiq.com</span>
                  </button>
                  <button
                    type="button"
                    onClick={fillDemoUser}
                    className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5 hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-700">User</span>
                    <span className="text-[10px] text-slate-400 font-mono leading-tight text-center">user1@gmail.com</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6 leading-relaxed">
            Access is invite-only. Ask an admin to send you an invitation.
          </p>
        </div>
      </div>
    </div>
  );
};
