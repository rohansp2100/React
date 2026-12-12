import { supabase } from './lib/supabase';

export default function App() {
  const isSupabaseReady = Boolean(supabase);

  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <div style={{ textAlign: 'center' }}>
        <h1>Hi this is Rohan's React Project</h1>
        <p style={{ color: '#666', fontSize: '0.9rem' }}>
          Supabase client: {isSupabaseReady ? 'Connected & ready' : 'Not configured'}
        </p>
      </div>
    </main>
  );
}