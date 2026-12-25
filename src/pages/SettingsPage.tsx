import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Palette, SlidersHorizontal, Bell, Sun, Moon, Monitor, Globe, RotateCcw,
  Key, CheckCircle2, XCircle, Loader2, Sparkles, Server, User, LogOut, Save, Check
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FORMATS, type AssetFormat, type AppSettings, type IconType } from '@/types';
import Modal from '@/components/ui/Modal';
import {
  fetchProviderSettings,
  updateProviderSettings,
  testProviderConnection,
  resetAssetLibraryApi,
  type ProviderSettings
} from '@/services/api';

export default function SettingsPage() {
  const { settings, updateSettings, user, updateUser, logout, assets, refreshAssets, backendConnected, toast } = useApp();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [providerSettings, setProviderSettings] = useState<ProviderSettings | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('tripo');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savingKey, setSavingKey] = useState(false);

  // User Profile state
  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [roleInput, setRoleInput] = useState(user.role);
  const [bioInput, setBioInput] = useState(user.bio || '');
  const [colorInput, setColorInput] = useState(user.avatarColor || '#8B5CF6');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setNameInput(user.name);
    setEmailInput(user.email);
    setRoleInput(user.role);
    setBioInput(user.bio || '');
    setColorInput(user.avatarColor || '#8B5CF6');
  }, [user]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      toast({ variant: 'warning', title: 'Name required', message: 'Full name cannot be empty.' });
      return;
    }
    if (!emailInput.trim()) {
      toast({ variant: 'warning', title: 'Email required', message: 'Email address cannot be empty.' });
      return;
    }

    updateUser({
      name: nameInput.trim(),
      email: emailInput.trim(),
      role: roleInput,
      bio: bioInput.trim(),
      avatarColor: colorInput,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
    toast({ variant: 'success', title: 'Profile updated', message: 'User details have been saved.' });
  };

  const handleLogout = () => {
    logout();
    toast({ variant: 'info', title: 'Logged out', message: 'You have been signed out.' });
    navigate('/login');
  };

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const ps = await fetchProviderSettings();
        if (mounted) {
          setProviderSettings(ps);
          setSelectedProvider(ps.activeProvider || 'tripo');
        }
      } catch {
        // Handled
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => updateSettings({ [key]: value });

  const resetLibrary = async () => {
    try {
      await resetAssetLibraryApi();
      await refreshAssets();
      setConfirmReset(false);
      toast({ variant: 'warning', title: 'Library cleared', message: 'All assets have been removed from the database.' });
    } catch (err: unknown) {
      toast({ variant: 'error', title: 'Reset failed', message: err instanceof Error ? err.message : 'Could not reset library.' });
    }
  };

  const handleSaveKey = async () => {
    if (!apiKeyInput.trim()) {
      toast({ variant: 'warning', title: 'Please enter an API key' });
      return;
    }
    setSavingKey(true);
    try {
      await updateProviderSettings(selectedProvider, apiKeyInput.trim());
      const refreshed = await fetchProviderSettings();
      setProviderSettings(refreshed);
      toast({ variant: 'success', title: 'Provider configured', message: `Saved API key for ${selectedProvider}` });
      setApiKeyInput('');
    } catch (err: unknown) {
      toast({ variant: 'error', title: 'Failed to save', message: err instanceof Error ? err.message : 'Could not save key.' });
    } finally {
      setSavingKey(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await testProviderConnection(selectedProvider, apiKeyInput.trim() || undefined);
      setTestResult({ success: res.success, message: res.message });
      if (res.success) {
        toast({ variant: 'success', title: 'Connection verified', message: res.message });
      } else {
        toast({ variant: 'error', title: 'Authentication failed', message: res.message });
      }
    } catch (err: unknown) {
      setTestResult({ success: false, message: err instanceof Error ? err.message : 'Could not contact provider.' });
    } finally {
      setTestingKey(false);
    }
  };

  const activeInfo = providerSettings?.providers[selectedProvider];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink-50">Settings</h1>
        <p className="text-xs text-ink-400">Manage user account, AI generation providers, and workspace preferences</p>
      </div>

      {/* User Account & Profile Section */}
      <Section icon={User} title="User Profile & Account" desc="View and update your personal credentials, studio role, and avatar">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-base-elevated p-4">
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-md ring-2 ring-white/10"
                style={{ backgroundColor: colorInput }}
              >
                {nameInput.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink-50">{nameInput || 'User'}</p>
                <p className="text-xs text-ink-400">{emailInput || 'user@polygen.ai'}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="chip !py-0.5 text-2xs !border-violet-500/40 !text-violet-300">
                    {roleInput}
                  </span>
                  <span className="text-2xs text-ink-500">Live Profile</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="btn-secondary !py-1.5 !text-xs"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary !border-error-500/40 !text-error-400 hover:!bg-error-500/10 !py-1.5 !text-xs flex items-center gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your full name"
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="your.email@example.com"
                className="input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Role / Creator Tier</label>
              <select
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="input"
              >
                <option value="Pro Creator">Pro Creator (Unlimited Text-to-3D)</option>
                <option value="Studio Artist">Studio Artist / 3D Modeler</option>
                <option value="Lead Game Dev">Lead Game Dev</option>
                <option value="3D Technical Artist">3D Technical Artist</option>
                <option value="Indie Developer">Indie Developer</option>
                <option value="Explorer">Explorer (Free Tier)</option>
              </select>
            </div>

            <div>
              <label className="label">Avatar Accent Color</label>
              <div className="flex items-center gap-2 pt-1.5">
                {[
                  '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B',
                  '#EF4444', '#EC4899', '#3B82F6', '#6366F1'
                ].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setColorInput(color)}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      colorInput === color ? 'scale-125 ring-2 ring-white shadow-md' : 'hover:scale-110 opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="label">Studio Bio / Description</label>
            <textarea
              value={bioInput}
              onChange={(e) => setBioInput(e.target.value)}
              rows={2}
              placeholder="Tell us about your 3D workflow and projects…"
              className="input resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-2xs text-ink-400">
              Changes reflect immediately across TopNav, Sidebar, and generated asset metadata.
            </span>
            <button
              type="submit"
              className="btn-primary flex items-center gap-1.5 px-4 py-2"
            >
              {profileSaved ? (
                <>
                  <Check className="h-4 w-4 text-success-300" /> Saved!
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Save Profile Changes
                </>
              )}
            </button>
          </div>
        </form>
      </Section>

      {/* Backend & AI Generation Provider */}
      <Section icon={Sparkles} title="AI Generation Provider" desc="Configure real text-to-3D inference credentials">
        <Row label="Backend API Service" hint="Status of the local FastAPI backend">
          <span className={`chip flex items-center gap-1.5 ${backendConnected ? '!border-success-500/40 !text-success-400' : '!border-error-500/40 !text-error-400'}`}>
            <Server className="h-3 w-3" /> {backendConnected ? 'Connected (Port 8000)' : 'Backend Offline'}
          </span>
        </Row>

        <Row label="Active Provider" hint="Select the 3D inference engine to use for text generation">
          <select
            value={selectedProvider}
            onChange={async (e) => {
              const newProv = e.target.value;
              setSelectedProvider(newProv);
              setTestResult(null);
              try {
                await updateProviderSettings(newProv, '');
                toast({ variant: 'info', title: 'Provider updated', message: `Active provider set to ${newProv}` });
              } catch {
                // Ignore
              }
            }}
            className="input !w-auto"
          >
            <option value="builtin">Built-in Procedural 3D Generator (Always Active)</option>
            <option value="tripo">Tripo3D API (Cloud AI)</option>
            <option value="meshy">Meshy AI API (Cloud AI)</option>
            <option value="huggingface">Hugging Face (TRELLIS / Hunyuan3D)</option>
            <option value="local">Local Self-Hosted Endpoint</option>
          </select>
        </Row>

        {activeInfo && (
          <div className="mt-2 rounded-lg border border-border bg-base-elevated p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-ink-100">{activeInfo.name}</p>
                <p className="text-2xs text-ink-400">{activeInfo.description}</p>
              </div>
              <span className={`chip text-2xs ${activeInfo.configured ? '!border-success-500/40 !text-success-400' : '!border-warning-500/40 !text-warning-400'}`}>
                {activeInfo.configured ? 'Configured' : 'Missing API Key'}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {activeInfo.requiredEnv ? (
                <>
                  <label className="text-2xs uppercase tracking-wide text-ink-400">
                    {activeInfo.requiredEnv}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={activeInfo.configured ? '•••••••••••••••• (Leave blank to keep existing)' : 'Enter API Key / Token…'}
                      className="input !py-1 text-xs"
                    />
                    <button
                      onClick={handleSaveKey}
                      disabled={savingKey}
                      className="btn-primary !py-1 !text-2xs flex-shrink-0"
                    >
                      {savingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Key className="h-3.5 w-3.5" />} Save
                    </button>
                    <button
                      onClick={handleTestConnection}
                      disabled={testingKey}
                      className="btn-secondary !py-1 !text-2xs flex-shrink-0"
                    >
                      {testingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Test'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-2xs text-ink-400">This generator operates locally with Trimesh without requiring any third-party API credentials.</p>
                  <button
                    onClick={handleTestConnection}
                    disabled={testingKey}
                    className="btn-secondary !py-1 !text-2xs flex-shrink-0"
                  >
                    {testingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Test Engine'}
                  </button>
                </div>
              )}

              {testResult && (
                <div className={`mt-2 flex items-center gap-1.5 text-2xs ${testResult.success ? 'text-success-400' : 'text-error-400'}`}>
                  {testResult.success ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Section>

      {/* Appearance */}
      <Section icon={Palette} title="Appearance" desc="Theme and visual preferences">
        <Row label="Theme" hint="Switch between dark and light mode">
          <div className="flex gap-1.5">
            <ToggleBtn active={settings.theme === 'dark'} onClick={() => set('theme', 'dark')} icon={Moon} label="Dark" />
            <ToggleBtn active={settings.theme === 'light'} onClick={() => set('theme', 'light')} icon={Sun} label="Light" />
          </div>
        </Row>
        <Row label="Reduce motion" hint="Disable non-essential animations">
          <Switch checked={settings.reduceMotion} onChange={(v) => set('reduceMotion', v)} />
        </Row>
      </Section>

      {/* Defaults */}
      <Section icon={SlidersHorizontal} title="Generation defaults" desc="Default settings for new generations">
        <Row label="Default quality" hint="Quality preset used when generating">
          <select value={settings.defaultQuality} onChange={(e) => set('defaultQuality', e.target.value as AppSettings['defaultQuality'])} className="input !w-auto">
            <option value="draft">Draft</option>
            <option value="standard">Standard</option>
            <option value="high">High</option>
            <option value="ultra">Ultra</option>
          </select>
        </Row>
        <Row label="Default format" hint="Export format applied to new assets">
          <select value={settings.defaultFormat} onChange={(e) => set('defaultFormat', e.target.value as AssetFormat)} className="input !w-auto">
            {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Row>
        <Row label="Auto-optimize" hint="Run light optimization after generation">
          <Switch checked={settings.autoOptimize} onChange={(v) => set('autoOptimize', v)} />
        </Row>
        <Row label="Ambient lighting" hint="Default viewport light intensity">
          <input type="range" min={0} max={1.5} step={0.05} value={settings.ambientLighting} onChange={(e) => set('ambientLighting', +e.target.value)} className="w-40 accent-violet-500" />
          <span className="ml-2 w-8 text-right font-mono text-xs text-ink-300">{settings.ambientLighting.toFixed(2)}</span>
        </Row>
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notifications" desc="How you stay informed">
        <Row label="In-app notifications" hint="Toast messages for actions and events">
          <Switch checked={settings.notifications} onChange={(v) => set('notifications', v)} />
        </Row>
      </Section>

      {/* Workspace */}
      <Section icon={Monitor} title="Workspace" desc="Manage your persistent database storage">
        <Row label="Assets in database" hint="Stored persistently on your server and disk">
          <span className="chip">{assets.length} items</span>
        </Row>
        <Row label="Reset database library" hint="Delete all assets from SQLite and storage">
          <button onClick={() => setConfirmReset(true)} className="btn-secondary !border-error-500/40 !text-error-500 hover:!bg-error-500/10">
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </Row>
      </Section>

      <div className="flex items-center gap-2 px-1 text-2xs text-ink-500">
        <Globe className="h-3 w-3" /> PolyGen AI · v2.0 · Full-Stack FastAPI Backend & Trimesh Pipeline
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset library?"
        size="sm"
        footer={
          <>
            <button onClick={() => setConfirmReset(false)} className="btn-secondary">Cancel</button>
            <button onClick={resetLibrary} className="btn-primary !bg-error-600 hover:!bg-error-500">Delete all</button>
          </>
        }
      >
        <p className="text-sm text-ink-200">This will permanently remove all {assets.length} assets and model files from your database and disk storage. This action cannot be undone.</p>
      </Modal>
    </div>
  );
}

function Section({ icon: Icon, title, desc, children }: { icon: IconType; title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="panel space-y-4 p-5">
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <Icon className="h-4 w-4 text-violet-400" />
        <div>
          <h2 className="text-sm font-semibold text-ink-100">{title}</h2>
          <p className="text-2xs text-ink-400">{desc}</p>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-medium text-ink-100">{label}</p>
        <p className="text-2xs text-ink-400">{hint}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}

function ToggleBtn({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: IconType; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition ${
        active ? 'border-violet-500/60 bg-violet-600/15 text-violet-300' : 'border-border bg-base-elevated text-ink-300 hover:border-border-strong'
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? 'bg-violet-600' : 'bg-base-elevated'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
