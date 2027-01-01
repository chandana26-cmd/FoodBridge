import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, ArrowLeft, KeyRound, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { authAPI } from '../services/api';
import { Alert } from '../components/Feedback';

export function ForgotPasswordPage() {
  const [step, setStep] = useState('request'); // 'request' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [devToken, setDevToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await authAPI.forgotPassword(email.trim());
      setMessage(data.message);
      if (data.data?.devResetToken) {
        setDevToken(data.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not process request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await authAPI.resetPassword({
        token: token.trim(),
        password,
      });
      setMessage(data.message);
      setStep('done');
    } catch (err) {
      setError(err.friendlyMessage || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>

        <div className="mt-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            {step === 'done' ? <CheckCircle2 className="h-5 w-5" /> : <HeartHandshake className="h-5 w-5" />}
          </div>
          <span className="font-display text-xl font-extrabold text-slate-900">
            Food<span className="text-emerald-600">Bridge</span>
          </span>
        </div>

        <h1 className="mt-5 font-display text-2xl font-bold text-slate-900">
          {step === 'request' && 'Forgot your password?'}
          {step === 'reset' && 'Set a new password'}
          {step === 'done' && 'Password updated!'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {step === 'request' && 'Enter your registered email to generate a 15-minute reset code.'}
          {step === 'reset' && 'Enter your reset code and choose a new password (min 6 chars).'}
          {step === 'done' && 'You can now sign in using your new password.'}
        </p>

        {error && (
          <Alert type="error" className="mt-4">
            {error}
          </Alert>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequestReset} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Registered email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.org"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {submitting ? 'Generating code...' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            {message && <Alert type="success">{message}</Alert>}

            {devToken && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">Local Dev Reset Code (no SMTP configured):</p>
                <p className="mt-1 break-all font-mono text-[11px] font-bold">{devToken}</p>
                <button
                  type="button"
                  onClick={() => setToken(devToken)}
                  className="mt-2 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                >
                  Use this code
                </button>
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Reset code</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset code"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">New password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Confirm new password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-6 space-y-4">
            <Alert type="success">{message}</Alert>
            <Link
              to="/login"
              className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Go to Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
