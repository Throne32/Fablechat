'use client';

import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, BookOpen, Check, Copy, Database, Download,
  Feather, LockKeyhole, LogOut, Mail, Moon, Pencil, Plus, RefreshCw, Search, Send,
  ShieldCheck, Sparkles, Trash2, UserRound, Users,
} from 'lucide-react';
import { api, type AdminOverview } from '../api';
import { useAuth } from './AuthProvider';
import { supabase } from '../lib/supabase';
import type { Role } from '../types';
import { MOCK_ROLES } from '../constants';
import { useAppLocation } from '../navigation';

type Navigate = (to: string) => void;

const roleInitial = (role?: Role) => (role?.name?.trim().charAt(0) || 'F').toUpperCase();
const roleTagline = (role?: Role) => role?.tagline || role?.style || 'Story Character';

const NocturneButton = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  className?: string;
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`nocturne-button nocturne-button--${variant} ${className}`}
  >
    {children}
  </button>
);

const Brand = ({ navigate, compact = false }: { navigate: Navigate; compact?: boolean }) => (
  <button className="nocturne-brand" onClick={() => navigate('/')} aria-label="FableChat home">
    <span className="nocturne-brand__mark"><BookOpen size={18} /></span>
    <span>
      <strong>FableChat</strong>
      {!compact && <small>Private character studio</small>}
    </span>
  </button>
);

export const SiteHeader = ({ active }: { active?: 'home' | 'characters' | 'forge' | 'ensemble' | 'admin' }) => {
  const [, navigate] = useAppLocation();
  const { user, isAdmin, signOut } = useAuth();
  const leave = async () => {
    await signOut();
    navigate('/');
  };
  return (
    <header className="nocturne-header">
      <Brand navigate={navigate} />
      <nav aria-label="Primary navigation">
        <button className={active === 'characters' ? 'active' : ''} onClick={() => navigate('/characters')}>Characters</button>
        <button className={active === 'ensemble' ? 'active' : ''} onClick={() => navigate('/group-chats')}>Ensemble</button>
        {isAdmin && <button className={active === 'admin' ? 'active' : ''} onClick={() => navigate('/admin')}>Admin</button>}
      </nav>
      <div className="nocturne-header__actions">
        <span className="nocturne-mode"><Moon size={14} /> Nocturne</span>
        <button
          className={`mobile-ensemble-link ${active === 'ensemble' ? 'active' : ''}`}
          onClick={() => navigate('/group-chats')}
          aria-label="Open ensemble dialogues"
        >
          <Users size={15} /> <span>Ensemble</span>
        </button>
        <NocturneButton onClick={() => navigate('/characters/new')}>
          <Plus size={15} /> Create character
        </NocturneButton>
        {user ? (
          <button className="account-button" onClick={leave} aria-label="Sign out" title={`Signed in as ${user.email || 'author'}`}>
            <span>{(user.email?.charAt(0) || 'A').toUpperCase()}</span><LogOut size={15} />
          </button>
        ) : (
          <button className="avatar-button" onClick={() => navigate('/login')} aria-label="Sign in"><UserRound size={17} /></button>
        )}
      </div>
    </header>
  );
};

export const SiteFooter = () => {
  const [, navigate] = useAppLocation();
  return (
    <footer className="nocturne-footer">
      <Brand navigate={navigate} compact />
      <p>A private nocturne studio for authors, novel architects, and worldbuilders.</p>
      <span>© 2026 FableChat</span>
    </footer>
  );
};

export const AdminPage = () => {
  const [, navigate] = useAppLocation();
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = () => {
    setLoading(true);
    setError('');
    api.getAdminOverview()
      .then(setOverview)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Could not load the admin overview.'))
      .finally(() => setLoading(false));
  };

  useEffect(loadOverview, []);

  const metrics = overview ? [
    { label: 'Author accounts', value: overview.users, icon: Users },
    { label: 'Private characters', value: overview.characters, icon: Feather },
    { label: 'Dialogues', value: overview.dialogues, icon: BookOpen },
    { label: 'Dialogue messages', value: overview.messages, icon: BarChart3 },
    { label: 'Ensembles', value: overview.ensembles, icon: UserRound },
    { label: 'Ensemble messages', value: overview.ensemble_messages, icon: Activity },
  ] : [];

  return (
    <div className="nocturne-page">
      <SiteHeader active="admin" />
      <main className="nocturne-section admin-console">
        <div className="breadcrumbs"><button onClick={() => navigate('/')}>Home</button><span>Administration</span></div>
        <div className="section-heading admin-heading">
          <div><span className="eyebrow"><ShieldCheck size={14} /> Protected workspace</span><h1>Studio overview</h1><p>Read-only operational totals for FableChat.</p></div>
          <NocturneButton variant="secondary" onClick={loadOverview} disabled={loading}><RefreshCw className={loading ? 'spin' : ''} size={15} /> Refresh</NocturneButton>
        </div>

        {loading && <div className="admin-loading" aria-live="polite"><RefreshCw className="spin" size={20} /> Loading protected overview…</div>}
        {!loading && error && <section className="admin-denied" role="alert"><ShieldCheck size={28} /><h2>Administrator access required</h2><p>{error}</p><NocturneButton variant="secondary" onClick={() => navigate('/')}>Return home</NocturneButton></section>}
        {!loading && overview && <>
          <section className="admin-status" aria-label="System status">
            <div><Database size={20} /><span><strong>Supabase</strong><small>Connected</small></span></div>
            <div><Activity size={20} /><span><strong>Gemini</strong><small>{overview.gemini_configured ? 'Configured' : 'Needs attention'}</small></span></div>
            <div><ShieldCheck size={20} /><span><strong>Administrator</strong><small>{overview.admin_email || user?.email}</small></span></div>
          </section>
          <section className="admin-metrics" aria-label="Application totals">
            {metrics.map(({ label, value, icon: Icon }) => <article key={label}><Icon size={18} /><span>{label}</span><strong>{value.toLocaleString()}</strong></article>)}
          </section>
          <p className="admin-timestamp">Updated {new Date(overview.generated_at).toLocaleString()}</p>
        </>}
      </main>
      <SiteFooter />
    </div>
  );
};

const useRoles = () => {
  const { session } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = () => {
    setLoading(true);
    setError('');
    if (!session) {
      setRoles(MOCK_ROLES);
      setError('Preview characters are shown. Sign in to open your private studio.');
      setLoading(false);
      return;
    }
    api.getRoles()
      .then(setRoles)
      .catch(() => {
        setRoles(MOCK_ROLES);
        setError('Your character library could not be loaded, so preview characters are shown.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(reload, []);
  return { roles, loading, error, reload };
};

const startChat = async (roleId: string | number, navigate: Navigate) => {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    navigate('/login?next=/characters');
    return;
  }
  const session = await api.createSession(roleId);
  navigate(`/chat/${session.id}`);
};

export const NocturneHomePage = () => {
  const [, navigate] = useAppLocation();
  const { roles, loading, error } = useRoles();
  const examples = roles.slice(0, 3);

  return (
    <div className="nocturne-page">
      <SiteHeader active="home" />
      <main>
        <section className="nocturne-home-hero">
          <div className="hero-ink">
            <span className="eyebrow"><Feather size={14} /> A studio for living characters</span>
            <h1>Give your characters somewhere to become real.</h1>
            <p>Confer with protagonists, test dialogue cadence, and discover what happens when the people in your story refuse the outline.</p>
            <div className="hero-actions">
              <NocturneButton onClick={() => navigate('/characters/new')}><Plus size={16} /> Create new character</NocturneButton>
              <NocturneButton variant="secondary" onClick={() => navigate('/characters')}>Enter the sanctuary</NocturneButton>
            </div>
            <div className="hero-proof"><ShieldCheck size={16} /><span>Private by design</span><i /> <span>Built for sustained story work</span></div>
          </div>
          <article className="hero-dialogue-card" aria-label="Character dialogue preview">
            <div className="folio-meta"><span>Live character folio</span><span className="status-dot">In voice</span></div>
            <blockquote>“The pass does not care whether you are brave. It only remembers whether you listened.”</blockquote>
            <div className="speaker-line"><span className="character-initial">A</span><div><strong>Aria the Wanderer</strong><small>Exiled scout · Ashen Peaks</small></div></div>
            <div className="margin-note"><Sparkles size={15} /> Cadence held across 12 scenes</div>
          </article>
        </section>

        <section className="nocturne-section" aria-labelledby="examples-title">
          <div className="section-heading">
            <div><span className="eyebrow">Examples</span><h2 id="examples-title">Meet the cast</h2></div>
            <button onClick={() => navigate('/characters')}>View all characters</button>
          </div>
          {error && <p className="inline-notice">{error}</p>}
          {loading ? <div className="folio-grid"><div className="folio-skeleton" /><div className="folio-skeleton" /><div className="folio-skeleton" /></div> : (
            <div className="folio-grid">
              {examples.map((role, index) => (
                <article className={`character-folio ${index === 0 ? 'character-folio--featured' : ''}`} key={role.id}>
                  <div className="folio-meta"><span>Folio {String(index + 1).padStart(2, '0')}</span><span className="status-dot">Ready</span></div>
                  <span className="character-initial character-initial--large">{roleInitial(role)}</span>
                  <h3>{role.name}</h3>
                  <p className="role-line">{roleTagline(role)}</p>
                  <p>{role.intro}</p>
                  <button onClick={() => startChat(role.id, navigate)}>Open dialogue</button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};

export const SignInPage = ({ initialMode = 'sign-in' }: { initialMode?: 'sign-in' | 'sign-up' }) => {
  const [, navigate] = useAppLocation();
  const { session } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const mode = initialMode;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (session) navigate('/characters');
  }, [navigate, session]);

  const destination = () => {
    const value = new URLSearchParams(window.location.search).get('next');
    return value?.startsWith('/') && !value.startsWith('//') ? value : '/characters';
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'sign-in') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        navigate(destination());
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/characters` },
        });
        if (authError) throw authError;
        if (data.session) navigate(destination());
        else setNotice('Check your inbox to confirm your email, then return here to sign in.');
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const socialSignIn = async () => {
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${destination()}` },
    });
    if (authError) {
      setError(authError.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <button className="back-link" onClick={() => navigate('/')}>Back to FableChat</button>
      <main className="auth-card">
        <Brand navigate={navigate} />
        <div><span className="eyebrow">Author sanctum</span><h1>{mode === 'sign-in' ? 'Sign in to FableChat' : 'Create your author account'}</h1><p>{mode === 'sign-in' ? 'Continue shaping your characters and dialogue.' : 'Keep every character, scene, and dialogue private to you.'}</p></div>
        <div className="auth-mode" role="tablist" aria-label="Authentication mode">
          <a className={mode === 'sign-in' ? 'active' : ''} href="/login" role="tab" aria-selected={mode === 'sign-in'}>Sign in</a>
          <a className={mode === 'sign-up' ? 'active' : ''} href="/signup" role="tab" aria-selected={mode === 'sign-up'}>Create account</a>
        </div>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="auth-email">Email address<div className="input-with-icon"><Mail size={16} /><input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="author@example.com" required /></div></label>
          <div className="auth-field"><div className="auth-field__label"><label htmlFor="auth-password">Password</label><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></div><div className="input-with-icon"><LockKeyhole size={16} /><input id="auth-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} minLength={8} placeholder="••••••••••••" required /></div></div>
          {error && <p className="auth-feedback auth-feedback--error" role="alert">{error}</p>}
          {notice && <p className="auth-feedback auth-feedback--success" role="status">{notice}</p>}
          <NocturneButton type="submit" className="wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</NocturneButton>
        </form>
        <div className="auth-divider"><span>or continue with</span></div>
        <div className="social-actions social-actions--single"><NocturneButton variant="secondary" disabled={busy} onClick={socialSignIn}><UserRound size={16} /> Continue with Google</NocturneButton></div>
        <p className="security-note"><ShieldCheck size={15} /> Your character data stays private.</p>
      </main>
    </div>
  );
};

export const CharactersPage = () => {
  const [, navigate] = useAppLocation();
  const { roles, loading, error, reload } = useRoles();
  const [query, setQuery] = useState('');
  const visibleRoles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return roles;
    return roles.filter((role) => [role.name, role.intro, role.style, role.worldview]
      .some((value) => value?.toLowerCase().includes(needle)));
  }, [query, roles]);
  const remove = async (role: Role) => {
    if (!window.confirm(`Delete ${role.name}? This cannot be undone.`)) return;
    try { await api.deleteRole(role.id); reload(); } catch (err: any) { window.alert(err.message || 'Could not delete character.'); }
  };

  return (
    <div className="nocturne-page">
      <SiteHeader active="characters" />
      <main className="nocturne-section character-library">
        <div className="breadcrumbs"><button onClick={() => navigate('/')}>Home</button><span>All characters</span></div>
        <div className="section-heading">
          <div><span className="eyebrow">Persona sanctuary</span><h1>Your characters</h1><p>Manage and speak with the story inhabitants you have created.</p></div>
          <NocturneButton onClick={() => navigate('/characters/new')}><Plus size={16} /> New character</NocturneButton>
        </div>
        <label className="character-search">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search characters, voices, or worlds" />
          {query && <button type="button" onClick={() => setQuery('')}>Clear</button>}
        </label>
        {error && <p className="inline-notice">{error}</p>}
        {loading ? <div className="folio-grid"><div className="folio-skeleton" /><div className="folio-skeleton" /><div className="folio-skeleton" /></div> : (
          <div className="library-grid">
            {visibleRoles.map((role) => (
              <article className="library-card" key={role.id}>
                <div className="library-card__top"><span className="character-initial character-initial--large">{roleInitial(role)}</span><span className="status-dot">{role.user_id ? 'Private character' : 'Starter template'}</span>{role.user_id && <button className="delete-icon" onClick={() => remove(role)} aria-label={`Delete ${role.name}`}><Trash2 size={15} /></button>}</div>
                <h2>{role.name}</h2><p className="role-line">{roleTagline(role)}</p><p className="library-card__quote">“{role.intro}”</p>
                <div className="cadence-row"><span>Cadence</span><strong>{role.style || 'Natural & deliberate'}</strong></div>
                <div className="card-actions">{role.user_id && <NocturneButton variant="secondary" onClick={() => navigate(`/characters/${role.id}/edit`)}><Pencil size={14} /> Edit</NocturneButton>}<NocturneButton variant="secondary" onClick={() => navigate(`/characters/${role.id}/review`)}>View sheet</NocturneButton><NocturneButton onClick={() => startChat(role.id, navigate)}>Chat now</NocturneButton></div>
              </article>
            ))}
            {!query && <button className="create-folio" onClick={() => navigate('/characters/new')}><Feather size={22} /><strong>Inscribe another character</strong><span>Shape a new persona, voice, motive, and history.</span><b>Open character forge</b></button>}
            {query && visibleRoles.length === 0 && <div className="character-search-empty"><Search size={22} /><strong>No matching characters</strong><span>Try a name, voice, or detail from their world.</span></div>}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
};

type ForgeData = { name: string; intro: string; worldview: string; style: string; boundaries: string };
const emptyForge: ForgeData = { name: '', intro: '', worldview: '', style: '', boundaries: '' };

export const CharacterForgePage = ({ roleId }: { roleId?: string }) => {
  const [, navigate] = useAppLocation();
  const [data, setData] = useState<ForgeData>(emptyForge);
  const [loadedRole, setLoadedRole] = useState<Role | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  const editing = Boolean(roleId);
  useEffect(() => {
    if (!roleId) return;
    api.getRole(roleId).then((role) => {
      if (!role.user_id) throw new Error('Starter templates cannot be edited.');
      setLoadedRole(role);
      setData({ name: role.name, intro: role.intro, worldview: role.worldview || '', style: role.style || '', boundaries: role.boundaries || '' });
    }).catch((error) => {
      window.alert(error.message || 'Could not load character.');
      navigate('/characters');
    });
  }, [navigate, roleId]);
  const update = (field: keyof ForgeData, value: string) => setData((current) => ({ ...current, [field]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!data.name || !data.intro) return;
    setSaving(true);
    try {
      const avatar = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23131b2e' width='200' height='200'/%3E%3Ctext x='50%25' y='55%25' text-anchor='middle' font-family='serif' font-size='92' fill='%23f59e0b'%3E${encodeURIComponent(data.name.charAt(0).toUpperCase())}%3C/text%3E%3C/svg%3E`;
      const role = editing && roleId
        ? await api.updateRole(roleId, { ...data, avatar_url: loadedRole?.avatar_url || avatar })
        : await api.createRole({ ...data, avatar_url: avatar });
      sessionStorage.setItem(`fable-role-${role.id}`, JSON.stringify(role));
      navigate(`/characters/${role.id}/review`);
    } catch (err: any) { window.alert(err.message || 'Could not create character.'); }
    finally { setSaving(false); }
  };
  const prompts = useMemo(() => step === 1 ? ['A reluctant ally with an old debt', 'A court diplomat who collects secrets', 'An archivist who remembers lost stars'] : step === 2 ? ['Clipped, guarded, and dryly observant', 'Silver-tongued, formal, and calculating', 'Warm, cryptic, and full of old metaphors'] : ['What do they want most?', 'What truth will they never admit?', 'What line will they never cross?'], [step]);

  return (
    <div className="nocturne-page forge-page">
      <SiteHeader active="forge" />
      <main className="forge-shell">
        <div className="breadcrumbs"><button onClick={() => navigate('/characters')}>Characters</button><span>{editing ? 'Edit character' : 'Create new character'}</span></div>
        <ol className="forge-steps">{['Basic info', 'Cadence & tastes', 'Backstory', 'Review'].map((label, index) => <li key={label} className={step >= index + 1 ? 'active' : ''}><span>{step > index + 1 ? <Check size={14} /> : index + 1}</span>{label}</li>)}</ol>
        <div className="forge-grid">
          <section className="assistant-panel"><div className="assistant-heading"><Sparkles size={18} /><div><strong>Character creation assistant</strong><small>Online · updating your folio</small></div></div><div className="assistant-message"><span>Assistant</span><p>{step === 1 ? 'Let us begin with the person at the heart of the story. Who are they, and what role do they play?' : step === 2 ? `Good. How does ${data.name || 'this character'} speak when they are trying not to reveal too much?` : 'Now give them history: the pressure, desire, or secret that keeps shaping every choice.'}</p></div><div className="quick-ideas"><span>Quick ideas</span>{prompts.map((prompt) => <button key={prompt} onClick={() => update(step === 1 ? 'intro' : step === 2 ? 'style' : 'worldview', prompt)}>{prompt}</button>)}</div></section>
          <form className="forge-form" onSubmit={submit}>
            <span className="eyebrow">{editing ? 'Revise character folio' : 'Character folio'} · Step {step} of 4</span>
            <h1>{step === 1 ? 'Who enters the story?' : step === 2 ? 'How do they sound?' : 'What shaped them?'}</h1>
            {step === 1 && <><label>Character name<input value={data.name} onChange={(e) => update('name', e.target.value)} placeholder="Sylvan the Ash-Keeper" required /></label><label>Role and introduction<textarea value={data.intro} onChange={(e) => update('intro', e.target.value)} placeholder="Describe who they are and the tension they bring..." required /></label></>}
            {step === 2 && <><label>Voice, cadence, and tone<textarea value={data.style} onChange={(e) => update('style', e.target.value)} placeholder="Quiet, clipped, sharp, lyrical..." required /></label><label>Boundaries<textarea value={data.boundaries} onChange={(e) => update('boundaries', e.target.value)} placeholder="What would they never do or say?" required /></label></>}
            {step >= 3 && <label>World and backstory<textarea className="tall" value={data.worldview} onChange={(e) => update('worldview', e.target.value)} placeholder="Where do they come from? What drives them? What are they hiding?" required /></label>}
            <div className="forge-actions">{step > 1 && <NocturneButton variant="secondary" onClick={() => setStep(step - 1)}>Back</NocturneButton>}{step < 3 ? <NocturneButton onClick={() => setStep(step + 1)} disabled={step === 1 ? (!data.name || !data.intro) : (!data.style || !data.boundaries)}>Continue</NocturneButton> : <NocturneButton type="submit" disabled={saving || !data.name || !data.intro || !data.style || !data.boundaries || !data.worldview}>{saving ? <RefreshCw className="spin" size={15} /> : <Send size={15} />} {editing ? 'Save changes' : 'Create character'}</NocturneButton>}</div>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export const CharacterReviewPage = ({ params }: { params: { id: string } }) => {
  const [, navigate] = useAppLocation();
  const [role, setRole] = useState<Role | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const saved = sessionStorage.getItem(`fable-role-${params.id}`);
    if (saved) {
      try {
        setRole(JSON.parse(saved));
        return;
      } catch {
        sessionStorage.removeItem(`fable-role-${params.id}`);
      }
    }
    api.getRoles()
      .then((items) => setRole(items.find((item) => String(item.id) === params.id) || null))
      .catch(() => setRole(MOCK_ROLES.find((item) => String(item.id) === params.id) || MOCK_ROLES[0] || null));
  }, [params.id]);
  if (!role) return <div className="nocturne-page"><SiteHeader /><main className="review-shell"><div className="folio-skeleton" /></main></div>;
  const sheet = `# ${role.name}\n\n${role.intro}\n\n## Voice\n${role.style || 'Natural dialogue'}\n\n## World\n${role.worldview || 'Not yet defined'}\n\n## Boundaries\n${role.boundaries || 'Not yet defined'}`;
  const copy = async () => { await navigator.clipboard.writeText(sheet); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const download = () => { const anchor = document.createElement('a'); anchor.href = URL.createObjectURL(new Blob([sheet], { type: 'text/markdown' })); anchor.download = `${role.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`; anchor.click(); URL.revokeObjectURL(anchor.href); };
  return (
    <div className="nocturne-page"><SiteHeader /><main className="review-shell"><div className="breadcrumbs"><button onClick={() => navigate('/characters/new')}>Back to character forge</button><span>Step 4 of 4 · Review and ready</span></div><section className="review-hero"><span className="ready-seal"><Check size={22} /></span><span className="eyebrow">Character ready · Primed for dialogue</span><h1>{role.name}</h1><p>{role.intro}</p><NocturneButton onClick={() => startChat(role.id, navigate)}>Begin dialogue</NocturneButton></section><div className="review-grid"><article><span className="eyebrow">Character summary</span><h2>Core drive and temperament</h2><p>{role.worldview || role.intro}</p><h3>Voice, cadence, and tone</h3><p>{role.style || 'Natural, responsive dialogue grounded in the character profile.'}</p></article><article><span className="eyebrow">Sample dialogue</span><h2>First encounter</h2><blockquote>“{role.intro}”</blockquote><small>Generated from the current character profile</small></article></div><div className="review-actions"><NocturneButton variant="secondary" onClick={download}><Download size={15} /> Export Markdown</NocturneButton><NocturneButton variant="secondary" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy sheet'}</NocturneButton></div></main><SiteFooter /></div>
  );
};
