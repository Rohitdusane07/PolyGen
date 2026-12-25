import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Boxes, Wand2, Sparkles, Shield, ArrowRight, Lock, Mail, User, Check,
  Layers, Zap, Eye, EyeOff
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
}

const DEMO_ACCOUNTS = [
  { name: 'Rohit Dusane', email: 'alex.rivera@polygen.ai', role: 'User', color: '#8B5CF6' },
  { name: 'Elena Rostova', email: 'elena.rostova@gamecraft.io', role: 'Lead Game Dev', color: '#06B6D4' },
  { name: 'Marcus Vance', email: 'marcus.v@renderforge.com', role: '3D Technical Artist', color: '#10B981' },
];

export default function AuthPage({ initialMode }: AuthPageProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, updateUser, toast } = useApp();

  const isSignupPath = location.pathname.includes('signup') || initialMode === 'signup';
  const [mode, setMode] = useState<'login' | 'signup'>(isSignupPath ? 'signup' : 'login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Pro Creator');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast({ variant: 'warning', title: 'Email required', message: 'Please enter a valid email address.' });
      return;
    }
    if (!password) {
      toast({ variant: 'warning', title: 'Password required', message: 'Please enter your password.' });
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      toast({ variant: 'warning', title: 'Name required', message: 'Please enter your full name.' });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const userName = mode === 'signup' ? name.trim() : (name.trim() || email.split('@')[0]);
      login(email.trim(), userName);
      if (mode === 'signup') {
        updateUser({ role, bio: `${role} creating assets with PolyGen AI.` });
      }
      toast({
        variant: 'success',
        title: mode === 'signup' ? 'Welcome to PolyGen AI!' : 'Welcome back!',
        message: `Signed in as ${userName}`,
      });
      navigate('/');
    }, 400);
  };

  const handleDemoLogin = (demo: typeof DEMO_ACCOUNTS[0]) => {
    login(demo.email, demo.name);
    updateUser({
      role: demo.role,
      avatarColor: demo.color,
      bio: `${demo.role} utilizing real-time AI 3D asset pipeline.`,
    });
    toast({
      variant: 'success',
      title: 'Demo account activated',
      message: `Signed in as ${demo.name} (${demo.role})`,
    });
    navigate('/');
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#07080c] px-4 py-8 text-ink-100">
      {/* Background glow effects */}
      <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-96 w-96 rounded-full bg-cyan-600/15 blur-[120px]" />

      <div className="relative z-10 grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-border bg-base-surface shadow-2xl lg:grid-cols-[1.1fr_1fr]">
        {/* Left hero panel */}
        <div className="relative flex flex-col justify-between border-b border-border p-8 lg:border-b-0 lg:border-r lg:p-10 bg-gradient-to-b from-base-elevated/40 via-base-surface to-base-surface">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-glow">
                <Boxes className="h-6 w-6 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-ink-50">
                  PolyGen<span className="text-violet-400"> AI</span>
                </span>
                <p className="text-2xs text-ink-400">Next-Gen Text-to-3D Generative Suite</p>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <h1 className="text-2xl font-bold tracking-tight text-ink-50 sm:text-3xl">
                {mode === 'login' ? 'Turn text descriptions into game-ready 3D' : 'Join the frontier of real-time 3D generation'}
              </h1>
              <p className="text-xs leading-relaxed text-ink-400">
                Generate high-poly and low-poly 3D models with clean manifold topology, vertex colors, and instant GLB/OBJ export.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <div className="flex items-start gap-3 rounded-xl border border-border bg-base-elevated/40 p-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                  <Wand2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink-100">Live Multi-Part Procedural Generator</p>
                  <p className="text-2xs text-ink-400">Chairs, vehicles, characters, weapons, and custom parametric geometries.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-border bg-base-elevated/40 p-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink-100">Persistent SQLite & Real-Time Sync</p>
                  <p className="text-2xs text-ink-400">Every asset, polygon decimation, and texture map stored on your server.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-border bg-base-elevated/40 p-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink-100">Direct GLB / OBJ Downloads</p>
                  <p className="text-2xs text-ink-400">Export standard binary models compatible with Blender, Unity, and Unreal.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-border">
            <p className="text-2xs font-semibold uppercase tracking-wider text-ink-400 mb-2">
              Quick One-Click Demo Sign-In:
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleDemoLogin(acc)}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-base-elevated px-2.5 py-1 text-2xs font-medium text-ink-200 transition hover:border-violet-500/50 hover:text-white"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: acc.color }} />
                  {acc.name.split(' ')[0]} ({acc.role})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-col justify-center p-8 lg:p-10">
          {/* Mode Switcher Tabs */}
          <div className="flex rounded-xl border border-border bg-base-elevated p-1 mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-ink-400 hover:text-ink-200'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-ink-400 hover:text-ink-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {mode === 'signup' && (
                <motion.div
                  key="signup-name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5"
                >
                  <label className="label">Full Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Jordan Hayes"
                      className="input pl-9"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@studio.com"
                  className="input pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="input pl-9 pr-9"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'signup' ? (
                <motion.div
                  key="signup-role"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3"
                >
                  <div className="space-y-1.5">
                    <label className="label">Primary Role / Usage</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="input"
                    >
                      <option value="Pro Creator">Pro Creator (Game dev & Real-time 3D)</option>
                      <option value="Studio Artist">Studio Artist / 3D Modeler</option>
                      <option value="Indie Developer">Indie Game Developer</option>
                      <option value="VFX Specialist">VFX & Virtual Production</option>
                      <option value="Hobbyist / Explorer">Hobbyist / Explorer</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="h-4 w-4 rounded border-border bg-base text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-2xs text-ink-400">
                      I agree to the <span className="text-violet-400 underline">Terms of Service</span> and <span className="text-violet-400 underline">Privacy Policy</span>.
                    </span>
                  </label>
                </motion.div>
              ) : (
                <div className="flex items-center justify-between text-2xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-border bg-base text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-ink-400">Remember this workstation</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => toast({ variant: 'info', title: 'Password Reset', message: 'A reset link has been dispatched to your email address.' })}
                    className="text-violet-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary mt-6 w-full flex items-center justify-center gap-2 py-2.5 text-sm"
            >
              {loading ? (
                <span>Authenticating…</span>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In to Studio' : 'Create Account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-ink-400">
            {mode === 'login' ? (
              <p>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="font-semibold text-violet-400 hover:underline"
                >
                  Create one now
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-semibold text-violet-400 hover:underline"
                >
                  Log in here
                </button>
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-center gap-4 text-2xs text-ink-500">
            <Link to="/" className="hover:text-ink-300">Return to Studio</Link>
            <span>·</span>
            <Link to="/settings" className="hover:text-ink-300">Provider Settings</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
