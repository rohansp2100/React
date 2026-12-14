import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { resolveLoginEmail, type ErpRole } from '../types/erp';

export default function AuthForm({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Plant Operations');
  const [requestedRole, setRequestedRole] = useState<Exclude<ErpRole, 'SuperAdmin'>>('Admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ensureProfileExists = async (
    userId: string,
    internalEmail: string,
    rawUsername: string,
    displayFullName: string,
    role: ErpRole,
    dept: string
  ) => {
    const { data: existing } = await supabase
      .from('erp_profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (!existing) {
      await supabase.from('erp_profiles').insert([
        {
          id: userId,
          username: rawUsername,
          email: internalEmail,
          full_name: displayFullName,
          role,
          department: dept,
          is_active: true,
        },
      ]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(cleanUser)) {
      setError('Username must be 3–30 characters (letters, numbers, dots, underscores, or hyphens).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const internalEmail = resolveLoginEmail(cleanUser);
    const isDefaultSuperAdmin =
      cleanUser.toLowerCase() === 'superadmin' && password === 'admin@123';

    if (mode === 'signin') {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password,
      });

      if (signInError) {
        // Auto-create SuperAdmin on first login with SuperAdmin / admin@123
        if (isDefaultSuperAdmin) {
          const { data: signUpData, error: bootstrapError } = await supabase.auth.signUp({
            email: internalEmail,
            password,
          });

          if (bootstrapError || !signUpData.user) {
            setError(bootstrapError?.message || 'Could not initialize SuperAdmin account.');
            setLoading(false);
            return;
          }

          await ensureProfileExists(
            signUpData.user.id,
            internalEmail,
            'SuperAdmin',
            'Plant Super Administrator',
            'SuperAdmin',
            'Executive Command'
          );
          onAuthenticated();
          setLoading(false);
          return;
        }

        setError('Invalid username or password.');
        setLoading(false);
        return;
      }

      if (data.user) {
        await ensureProfileExists(
          data.user.id,
          internalEmail,
          isDefaultSuperAdmin ? 'SuperAdmin' : cleanUser,
          isDefaultSuperAdmin ? 'Plant Super Administrator' : cleanUser,
          isDefaultSuperAdmin ? 'SuperAdmin' : 'Operator',
          isDefaultSuperAdmin ? 'Executive Command' : 'Production'
        );
        onAuthenticated();
      }
    } else {
      if (cleanUser.toLowerCase() === 'superadmin') {
        setError('The username "SuperAdmin" is reserved.');
        setLoading(false);
        return;
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: internalEmail,
        password,
      });

      if (signUpError || !signUpData.user) {
        setError(
          signUpError?.message.includes('already registered')
            ? 'This username is already taken.'
            : signUpError?.message || 'Registration failed.'
        );
        setLoading(false);
        return;
      }

      if (!signUpData.session) {
        setError('Turn OFF "Confirm email" in Supabase → Authentication → Providers → Email for instant username login.');
        setLoading(false);
        return;
      }

      await ensureProfileExists(
        signUpData.user.id,
        internalEmail,
        cleanUser,
        fullName.trim() || cleanUser,
        requestedRole,
        department
      );
      onAuthenticated();
    }

    setLoading(false);
  };

  const fillSuperAdmin = () => {
    setMode('signin');
    setUsername('SuperAdmin');
    setPassword('admin@123');
    setError(null);
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        background:
          'radial-gradient(circle at top right, rgba(245, 158, 11, 0.12), transparent 45%), var(--bg-app)',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 430, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: 'var(--accent)',
              color: 'var(--accent-text)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: '1.2rem',
            }}
          >
            NX
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '0.02em' }}>NEXIS ERP</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Industrial Manufacturing & Operations Control
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            background: 'var(--bg-input)',
            padding: 4,
            borderRadius: 8,
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            style={{
              background: mode === 'signin' ? 'var(--bg-card)' : 'transparent',
              borderColor: mode === 'signin' ? 'var(--border)' : 'transparent',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            style={{
              background: mode === 'signup' ? 'var(--bg-card)' : 'transparent',
              borderColor: mode === 'signup' ? 'var(--border)' : 'transparent',
            }}
          >
            Register User
          </button>
        </div>

        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #991b1b',
              color: '#fca5a5',
              padding: 10,
              borderRadius: 6,
              marginBottom: 14,
              fontSize: '0.88rem',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              Username
            </label>
            <input
              type="text"
              placeholder={mode === 'signin' ? 'SuperAdmin' : 'e.g. anil_kumar'}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              style={{ width: '100%' }}
            />
          </div>

          {mode === 'signup' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Anil Kumar"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                    Role
                  </label>
                  <select
                    value={requestedRole}
                    onChange={(e) => setRequestedRole(e.target.value as Exclude<ErpRole, 'SuperAdmin'>)}
                    style={{ width: '100%' }}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Operator">Operator</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                    Department
                  </label>
                  <select value={department} onChange={(e) => setDepartment(e.target.value)} style={{ width: '100%' }}>
                    <option value="Plant Operations">Plant Operations</option>
                    <option value="CNC & Machining">CNC & Machining</option>
                    <option value="Warehouse & Logistics">Warehouse & Logistics</option>
                    <option value="Quality Control">Quality Control</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              style={{ width: '100%' }}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: 4, padding: 10 }}>
            {loading
              ? 'Authenticating...'
              : mode === 'signin'
              ? 'Sign In to Nexis'
              : 'Create Account'}
          </button>
        </form>

        {mode === 'signin' && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              Default Root: <strong style={{ color: 'var(--text-primary)' }}>SuperAdmin</strong>
            </span>
            <button type="button" onClick={fillSuperAdmin} style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
              Auto-fill SuperAdmin
            </button>
          </div>
        )}
      </div>
    </main>
  );
}