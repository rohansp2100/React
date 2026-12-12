import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthForm() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (signUpError) {
        setError(signUpError.message);
      } else if (!data.session) {
        setMessage('Account created! Please check your email inbox to confirm your address, then sign in.');
        setMode('signin');
      }
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
      }
    }

    setLoading(false);
  };

  return (
    <main style={{ maxWidth: 400, margin: '80px auto', padding: '0 16px', fontFamily: 'system-ui' }}>
      <div style={{ border: '1px solid #ddd', borderRadius: 10, padding: 24 }}>
        <h1 style={{ marginTop: 0 }}>{mode === 'signin' ? 'Sign In' : 'Create Account'}</h1>
        <p style={{ color: '#555', fontSize: '0.9rem', marginBottom: 20 }}>
          {mode === 'signin'
            ? 'Sign in to access your Contacts Directory dashboard.'
            : 'Register to start managing your personal Contacts Directory.'}
        </p>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 6, marginBottom: 14 }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{ background: '#dcfce7', color: '#166534', padding: 10, borderRadius: 6, marginBottom: 14 }}>
            {message}
          </div>
        )}

        <form onSubmit={handleAuth} style={{ display: 'grid', gap: 12 }}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: 10 }}
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
            style={{ padding: 10 }}
          />
          <button type="submit" disabled={loading} style={{ padding: '10px 16px', cursor: 'pointer', fontWeight: 600 }}>
            {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center', fontSize: '0.9rem' }}>
          {mode === 'signin' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setMessage(null);
                }}
                style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', padding: 0 }}
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setMessage(null);
                }}
                style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', padding: 0 }}
              >
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}