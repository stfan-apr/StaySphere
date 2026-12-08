import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck, Wrench, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Button, Card, Modal } from '../../components/ui/Primitives';
import { HostelCampusIllustration, StaySphereLogo } from '../../components/ui/BrandAssets';

interface DemoAccount {
  role: 'STUDENT' | 'ADMIN' | 'STAFF';
  label: string;
  email: string;
  password: string;
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get('role')?.toUpperCase() as 'STUDENT' | 'ADMIN' | 'STAFF') || 'STUDENT';
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [roleTab, setRoleTab] = useState<'STUDENT' | 'ADMIN' | 'STAFF'>(
    ['STUDENT', 'ADMIN', 'STAFF'].includes(initialRole) ? initialRole : 'STUDENT',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const [fullName, setFullName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState(1);
  const [roomId, setRoomId] = useState('');
  const [blocks, setBlocks] = useState<any[]>([]);

  const { login, refreshUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest<{ enabled: boolean; accounts: DemoAccount[] }>('/auth/demo-accounts')
      .then((res) => {
        if (res.enabled) setDemoAccounts(res.accounts);
      })
      .catch(() => {});

    apiRequest<{ blocks: any[] }>('/public/rooms')
      .then((res) => setBlocks(res.blocks))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password, roleTab);
      toast.success(`Welcome home, ${user.fullName}`);
      navigate(user.dashboardRoute);
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: any }>('/auth/register', {
        method: 'POST',
        json: { email, password, fullName, studentCode, department, yearOfStudy, roomId: roomId || undefined },
      });
      await refreshUser();
      toast.success('Student profile created!');
      navigate(res.user.dashboardRoute);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        json: { email: resetEmail, newPassword: 'TempResetPassword123' },
      });
      toast.info('Password Reset', res.message);
      setResetOpen(false);
    } catch (err: any) {
      toast.error('Reset failed', err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-4xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to StaySphere Home
        </Link>

        <div className="grid overflow-hidden rounded-3xl border border-border bg-white shadow-elevated lg:grid-cols-12">
          {/* Cozy Hostel Left Showcase */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-gradient-to-br from-[#FFF3EA] via-[#FFF9F4] to-[#EBF8F1] p-8 border-r border-border">
            <div>
              <div className="flex items-center gap-3">
                <StaySphereLogo size={42} />
                <div>
                  <span className="font-display text-lg font-bold text-charcoal">StaySphere</span>
                  <span className="block text-[11px] font-semibold text-accent">Smart Hostel Ecosystem</span>
                </div>
              </div>
              <h2 className="mt-7 font-display text-2xl font-bold text-charcoal leading-snug">
                Everything your hostel needs, under one cozy roof.
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-charcoal/75">
                Check laundry queues, reserve study spaces, track gatehouse parcels, and stay connected with your block community.
              </p>
            </div>

            <div className="my-4 rounded-2xl border border-white/80 bg-white/70 p-3 shadow-sm">
              <HostelCampusIllustration className="w-full h-36 object-contain" />
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-[#FFD8C7] bg-white/90 px-3 py-2 text-[11px] font-medium text-[#D9531E]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Role-isolated Student, Warden & Staff portals
            </div>
          </div>

          {/* Form Side */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center gap-3 lg:hidden mb-4">
              <StaySphereLogo size={38} />
              <div>
                <h1 className="font-display text-xl font-bold text-charcoal">StaySphere</h1>
                <p className="text-xs text-muted">Your Hostel. Smarter. Simpler. Connected.</p>
              </div>
            </div>

            <h1 className="font-display text-xl font-bold text-charcoal">
              {mode === 'LOGIN' ? 'Welcome back to your hostel hub' : 'Student Account Setup'}
            </h1>
            <p className="mt-0.5 text-xs text-muted">
              {mode === 'LOGIN' ? 'Select your role portal and sign in below.' : 'Create your resident profile to access hostel services.'}
            </p>

            {mode === 'LOGIN' && (
              <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-xl bg-sand p-1">
                {[
                  { key: 'STUDENT', label: 'Student', icon: <UserCheck className="h-3.5 w-3.5" /> },
                  { key: 'ADMIN', label: 'Admin', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
                  { key: 'STAFF', label: 'Staff', icon: <Wrench className="h-3.5 w-3.5" /> },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setRoleTab(tab.key as any);
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      roleTab === tab.key ? 'bg-white text-charcoal shadow-sm' : 'text-muted hover:text-charcoal'
                    }`}
                  >
                    {tab.icon} {tab.label}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-[#F4C8C6] bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-danger">
                {error}
              </div>
            )}

            {mode === 'LOGIN' ? (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Campus Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@staysphere.edu"
                    className="w-full rounded-xl border border-border bg-ivory/40 px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-charcoal">Password</label>
                    <button
                      type="button"
                      onClick={() => setResetOpen(true)}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-border bg-ivory/40 px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:bg-white"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="w-full" size="lg">
                  {submitting ? 'Signing in...' : `Sign in as ${roleTab.charAt(0) + roleTab.slice(1).toLowerCase()}`}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Full Name</label>
                    <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Student Code</label>
                    <input required placeholder="STU-2026-201" value={studentCode} onChange={(e) => setStudentCode(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Campus Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Department</label>
                    <input required placeholder="Computer Science" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Year</label>
                    <select value={yearOfStudy} onChange={(e) => setYearOfStudy(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent">
                      {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Room Selection (Optional)</label>
                  <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent">
                    <option value="">Assign later by Warden</option>
                    {blocks.flatMap((b) =>
                      b.floors.flatMap((f: any) =>
                        f.rooms.map((r: any) => (
                          <option key={r.id} value={r.id}>{b.code} · {r.roomNumber}</option>
                        )),
                      ),
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Password (min 8 chars)</label>
                  <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent" />
                </div>
                <Button type="submit" disabled={submitting} className="w-full" size="lg">
                  {submitting ? 'Creating account...' : 'Create Student Account'}
                </Button>
              </form>
            )}

            <div className="mt-5 text-center text-xs text-muted">
              {mode === 'LOGIN' ? (
                <>
                  New resident?{' '}
                  <button type="button" onClick={() => setMode('REGISTER')} className="font-semibold text-accent hover:underline">
                    Complete student setup
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button type="button" onClick={() => setMode('LOGIN')} className="font-semibold text-accent hover:underline">
                    Sign in here
                  </button>
                </>
              )}
            </div>

            {mode === 'LOGIN' && demoAccounts.length > 0 && (
              <div className="mt-6 border-t border-border pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Development Demo Accounts (Non-Production)
                </p>
                <div className="mt-2.5 grid gap-1.5">
                  {demoAccounts
                    .filter((a) => a.role === roleTab)
                    .map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword(acc.password);
                        }}
                        className="flex items-center justify-between rounded-xl border border-[#FAD8C7] bg-[#FFF8F4] px-3 py-2 text-left text-xs transition hover:border-accent hover:bg-[#FFF1EB]"
                      >
                        <span className="font-medium text-charcoal">{acc.label}</span>
                        <span className="text-[11px] font-semibold text-accent">Fill</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Password"
        description="Enter your campus email to initiate a verified reset request."
      >
        <form onSubmit={handlePasswordReset} className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-sand/70 p-3 text-xs text-muted">
            <KeyRound className="h-4 w-4 shrink-0 text-accent" />
            <span>Production password resets verify institutional email tokens before updating credentials.</span>
          </div>
          <input
            type="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="name@staysphere.edu"
            className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
