import { useMemo, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import type { ErpRole, PersonnelRecord } from '../../types/erp';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

interface Props {
  role: ErpRole;
  personnel: PersonnelRecord[];
  onRefresh: () => Promise<void>;
}

export default function PersonnelPage({ role, personnel, onRefresh }: Props) {
  const canManage = role === 'SuperAdmin' || role === 'Admin';
  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [shift, setShift] = useState('Shift A (06:00-14:00)');
  const [designation, setDesignation] = useState('Machine Operator');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female' | 'Other'>('All');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return personnel.filter((p) => {
      const matchesGender = genderFilter === 'All' || p.gender === genderFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.mobile_no.includes(q) ||
        p.designation.toLowerCase().includes(q);
      return matchesGender && matchesQuery;
    });
  }, [personnel, searchQuery, genderFilter]);

  const resetForm = () => {
    setName('');
    setMobileNo('');
    setAge('');
    setGender('Male');
    setShift('Shift A (06:00-14:00)');
    setDesignation('Machine Operator');
    setEditingId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setError(null);

    const cleanMobile = mobileNo.replace(/\D/g, '');
    const parsedAge = Number(age);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 75) {
      setError('Industrial workforce age must be between 18 and 75.');
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      mobile_no: cleanMobile,
      age: parsedAge,
      gender,
      shift,
      designation: designation.trim(),
    };

    const { error: dbError } = editingId
      ? await supabase.from('erp_personnel').update(payload).eq('id', editingId)
      : await supabase.from('erp_personnel').insert([payload]);

    if (dbError) setError(dbError.message);
    else {
      resetForm();
      await onRefresh();
    }
    setSaving(false);
  };

  const handleEdit = (person: PersonnelRecord) => {
    setEditingId(person.id);
    setName(person.name);
    setMobileNo(person.mobile_no);
    setAge(String(person.age));
    setGender(person.gender);
    setShift(person.shift);
    setDesignation(person.designation);
  };

  const handleDelete = async (id: string) => {
    if (!canManage) return;
    const { error: delError } = await supabase.from('erp_personnel').delete().eq('id', id);
    if (delError) setError(delError.message);
    else {
      if (editingId === id) resetForm();
      await onRefresh();
    }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #991b1b', color: '#fca5a5', padding: 10, borderRadius: 6 }}>
          {error}
        </div>
      )}

      {canManage && (
        <form
          onSubmit={handleSubmit}
          className="card"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}
        >
          <input type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input
            type="tel"
            inputMode="numeric"
            placeholder="10-digit Mobile No"
            value={mobileNo}
            onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
            maxLength={10}
            required
          />
          <input type="number" min={18} max={75} placeholder="Age (18-75)" value={age} onChange={(e) => setAge(e.target.value)} required />
          <select value={gender} onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input type="text" placeholder="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} required />
          <select value={shift} onChange={(e) => setShift(e.target.value)}>
            <option value="Shift A (06:00-14:00)">Shift A (06:00-14:00)</option>
            <option value="Shift B (14:00-22:00)">Shift B (14:00-22:00)</option>
            <option value="Shift C (22:00-06:00)">Shift C (22:00-06:00)</option>
            <option value="General (09:00-18:00)">General (09:00-18:00)</option>
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={saving} className="btn-primary" style={{ flex: 1 }}>
              {saving ? 'Saving...' : editingId ? 'Update' : '+ Add Staff'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Search personnel by name, mobile, or designation..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: '1 1 250px' }}
        />
        <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value as 'All' | 'Male' | 'Female' | 'Other')}>
          <option value="All">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Showing {filtered.length} of {personnel.length}
        </span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Mobile No</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Designation</th>
              <th>Assigned Shift</th>
              {canManage && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canManage ? 7 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                  No personnel records found.
                </td>
              </tr>
            ) : (
              filtered.map((person) => (
                <tr key={person.id}>
                  <td style={{ fontWeight: 600 }}>{person.name}</td>
                  <td>{person.mobile_no}</td>
                  <td>{person.age}</td>
                  <td>{person.gender}</td>
                  <td>{person.designation}</td>
                  <td>{person.shift}</td>
                  {canManage && (
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleEdit(person)} style={{ padding: '4px 10px' }}>
                        Edit
                      </button>
                      <button onClick={() => handleDelete(person.id)} className="btn-danger" style={{ padding: '4px 10px' }}>
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}