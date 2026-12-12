import { useEffect, useState, type FormEvent } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabase';

interface Contact {
  id: string;
  name: string;
  mobile_no: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
}

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editingId, setEditingId] = useState<string | null>(null);

  // 1. READ: Fetch all rows from Supabase
  const fetchContacts = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setContacts((data as Contact[]) || []);
      setError(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchContacts();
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

  const resetForm = () => {
    setName('');
    setMobileNo('');
    setAge('');
    setGender('Male');
    setEditingId(null);
  };

  // 2. CREATE or UPDATE: Handle form submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAge = Number(age);
    if (!name.trim() || !mobileNo.trim() || Number.isNaN(parsedAge)) {
      setError('Please fill in all fields properly.');
      return;
    }

    setSaving(true);

    if (editingId) {
      const { error: updateError } = await supabase
        .from('contacts')
        .update({
          name: name.trim(),
          mobile_no: mobileNo.trim(),
          age: parsedAge,
          gender,
        })
        .eq('id', editingId);

      if (updateError) setError(updateError.message);
      else {
        resetForm();
        await fetchContacts();
      }
    } else {
      const { error: insertError } = await supabase.from('contacts').insert([
        {
          name: name.trim(),
          mobile_no: mobileNo.trim(),
          age: parsedAge,
          gender,
        },
      ]);

      if (insertError) setError(insertError.message);
      else {
        resetForm();
        await fetchContacts();
      }
    }

    setSaving(false);
  };

  // Load row into form for editing
  const handleEdit = (contact: Contact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setMobileNo(contact.mobile_no);
    setAge(String(contact.age));
    setGender(contact.gender);
  };

  // 3. DELETE: Remove row by ID
  const handleDelete = async (id: string) => {
    setError(null);
    const { error: deleteError } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      if (editingId === id) resetForm();
      await fetchContacts();
    }
  };

  return (
    <main style={{ maxWidth: 800, margin: '40px auto', padding: '0 16px', fontFamily: 'system-ui' }}>
      <h1>Contacts Directory</h1>

      {error && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 6, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          padding: 16,
          border: '1px solid #ddd',
          borderRadius: 8,
          marginBottom: 24,
        }}
      >
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ padding: 8 }}
        />
        <input
          type="tel"
          placeholder="Mobile No"
          value={mobileNo}
          onChange={(e) => setMobileNo(e.target.value)}
          required
          style={{ padding: 8 }}
        />
        <input
          type="number"
          placeholder="Age"
          min={0}
          max={130}
          value={age}
          onChange={(e) => setAge(e.target.value)}
          required
          style={{ padding: 8 }}
        />
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
          style={{ padding: 8 }}
        >
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" disabled={saving} style={{ padding: '8px 16px', cursor: 'pointer' }}>
            {saving ? 'Saving...' : editingId ? 'Update' : 'Add'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} style={{ padding: '8px 12px', cursor: 'pointer' }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Data Table */}
      {loading ? (
        <p>Loading records...</p>
      ) : contacts.length === 0 ? (
        <p style={{ color: '#666' }}>No records yet. Add your first entry above.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #ddd' }}>
              <th style={{ padding: 10 }}>Name</th>
              <th style={{ padding: 10 }}>Mobile No</th>
              <th style={{ padding: 10 }}>Age</th>
              <th style={{ padding: 10 }}>Gender</th>
              <th style={{ padding: 10 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((person) => (
              <tr key={person.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 10 }}>{person.name}</td>
                <td style={{ padding: 10 }}>{person.mobile_no}</td>
                <td style={{ padding: 10 }}>{person.age}</td>
                <td style={{ padding: 10 }}>{person.gender}</td>
                <td style={{ padding: 10, display: 'flex', gap: 8 }}>
                  <button onClick={() => handleEdit(person)} style={{ cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(person.id)}
                    style={{ color: '#b91c1c', cursor: 'pointer' }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}