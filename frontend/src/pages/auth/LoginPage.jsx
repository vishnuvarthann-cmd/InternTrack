import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin / HR', email: 'admin@interntrack.io', password: 'Password123!' },
  { label: 'Mentor', email: 'vishnuvarthan@interntrack.io', password: 'Password123!' },
  { label: 'Student', email: 'gayathri@interntrack.io', password: 'Password123!' }
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}`);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'mentor') navigate('/mentor');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.error || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <img src="/logo.png" alt="InternTrack Logo" className="mx-auto h-16 w-16 rounded-xl object-contain bg-white p-1 border border-[#E2E8F0] shadow-sm" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#111827]">Sign in to InternTrack</h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          Enterprise Internship Management &amp; Digital Certification
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="it-card p-6 sm:p-8">
          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="it-label">Work or Academic Email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="it-input pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="it-label">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#94A3B8] absolute left-3 top-2.5" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="it-input pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="it-btn-navy w-full py-2.5 mt-2"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
              Quick Demo Access
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-medium text-[#111827] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#2563EB]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Verify an Internship Certificate</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
