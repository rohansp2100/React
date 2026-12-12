import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import AuthForm from './components/AuthForm';
import Dashboard from './components/Dashboard';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured) {
    return (
      <main style={{ maxWidth: 600, margin: '40px auto', fontFamily: 'system-ui', color: '#991b1b' }}>
        <h2>Supabase Environment Variables Missing</h2>
        <p>
          Ensure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> are set in{' '}
          <strong>Cloudflare Settings → Builds → Build variables</strong> (and <code>.env.local</code> locally), then
          redeploy.
        </p>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', fontFamily: 'system-ui' }}>
        <p>Checking session...</p>
      </main>
    );
  }

  return session ? <Dashboard user={session.user} /> : <AuthForm />;
}