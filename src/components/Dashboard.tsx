import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Contact {
  id: string;
  name: string;
  mobile_no: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
}

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export default function Dashboard({ user }: { user: User }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit form state
  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female' | 'Other'>('All');

  const fetchContacts = async () => {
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

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((person) => {
      const matchesGender = genderFilter === 'All' || person.gender === genderFilter;
      const matchesQuery =
        !q ||
        person.name.toLowerCase().includes(q) ||
        person.mobile_no.toLowerCase().includes(q);
      return matchesGender && matchesQuery;
    });
  }, [contacts, searchQuery, genderFilter]);

  const resetForm = () => {
    setName('');
    setMobileNo('');
    setAge('');
    setGender('Male');
    setEditingId(null);
  };

  const handleMobileChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
    setMobileNo(digitsOnly);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const cleanMobile = mobileNo.replace(/\D/g, '');
    const parsedAge = Number(age);

    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    if (!INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      setError('Age must be a valid number between 0 and 130.');
      return;
    }

    const isDuplicate = contacts.some(
      (c) => c.mobile_no === cleanMobile && c.id !== editingId
    );
    if (isDuplicate) {
      setError(`Mobile number ${cleanMobile} already exists in your directory.`);
      return;
    }

    setSaving(true);

    if (editingId) {
      const { error: updateError } = await supabase
        .from('contacts')
        .update({
          name: trimmedName,
          mobile_no: cleanMobile,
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
          user_id: user.id,
          name: trimmedName,
          mobile_no: cleanMobile,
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

  const handleEdit = (contact: Contact) => {
    setError(null);
    setEditingId(contact.id);
    setName(contact.name);
    setMobileNo(contact.mobile_no);
    setAge(String(contact.age));
    setGender(contact.gender);
  };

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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const hasActiveFilters = searchQuery.trim() !== '' || genderFilter !== 'All';

  return (
    <main style={{ maxWidth: 850, margin: '32px auto', padding: '0 16px', fontFamily: 'system-ui' }}>
      {/* Top Dashboard Header */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          paddingBottom: 16,
          marginBottom: 24,
          borderBottom: '1px solid #ddd',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Contacts Directory</h1>
          <span style={{ color: '#555', fontSize: '0.85rem' }}>Signed in as {user.email}</span>
        </div>
        <button onClick={handleSignOut} style={{ padding: '8px 14px', cursor: 'pointer' }}>
          Sign Out
        </button>
      </header>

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
          marginBottom: 20,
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
          inputMode="numeric"
          placeholder="10-digit Mobile No"
          value={mobileNo}
          onChange={(e) => handleMobileChange(e.target.value)}
          maxLength={10}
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

      {/* Search & Gender Filter Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <input
          type="search"
          placeholder="Search by name or mobile no..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: '1 1 240px', padding: 8 }}
        />
        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value as 'All' | 'Male' | 'Female' | 'Other')}
          style={{ padding: 8 }}
        >
          <option value="All">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setGenderFilter('All');
            }}
            style={{ padding: '8px 12px', cursor: 'pointer' }}
          >
            Clear
          </button>
        )}
        <span style={{ color: '#555', fontSize: '0.9rem', marginLeft: 'auto' }}>
          Showing {filteredContacts.length} of {contacts.length}
        </span>
      </div>

      {/* Data Table */}
      {loading ? (
        <p>Loading records...</p>
      ) : contacts.length === 0 ? (
        <p style={{ color: '#666' }}>No records yet. Add your first entry above.</p>
      ) : filteredContacts.length === 0 ? (
        <p style={{ color: '#666' }}>No matching records found for your current search or filter.</p>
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
            {filteredContacts.map((person) => (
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