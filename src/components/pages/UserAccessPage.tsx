import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { ErpProfile, ErpRole } from '../../types/erp';

interface Props {
  currentProfile: ErpProfile;
  profiles: ErpProfile[];
  onRefresh: () => Promise<void>;
}

export default function UserAccessPage({ currentProfile, profiles, onRefresh }: Props) {
  const isSuperAdmin = currentProfile.role === 'SuperAdmin';
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleRoleChange = async (target: ErpProfile, nextRole: ErpRole) => {
    if (!isSuperAdmin || target.username.toLowerCase() === 'superadmin') return;
    setError(null);
    setUpdatingId(target.id);

    const { error: updateError } = await supabase
      .from('erp_profiles')
      .update({ role: nextRole })
      .eq('id', target.id);

    if (updateError) setError(updateError.message);
    else await onRefresh();

    setUpdatingId(null);
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card" style={{ borderLeft: '4px solid var(--accent)' }}>
        <h3 style={{ margin: '0 0 6px 0', fontSize: '1rem' }}>Nexis Role-Based Access Control (RBAC) Matrix</h3>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          <strong>SuperAdmin:</strong> Full system authority, role promotion/demotion, and all plant modules.{' '}
          <strong>Admin:</strong> Create/edit/delete work orders, inventory, and workforce records.{' '}
          <strong>Operator:</strong> View plant data and update shop-floor work-order statuses.
        </p>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #991b1b', color: '#fca5a5', padding: 10, borderRadius: 6 }}>
          {error}
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Full Name</th>
              <th>Department</th>
              <th>System Login ID</th>
              <th>Assigned Role</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((user) => {
              const isRoot = user.username.toLowerCase() === 'superadmin';
              return (
                <tr key={user.id}>
                  <td style={{ fontWeight: 700 }}>{user.username}</td>
                  <td>{user.full_name}</td>
                  <td>{user.department}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{user.email}</td>
                  <td>
                    {isSuperAdmin && !isRoot ? (
                      <select
                        value={user.role}
                        disabled={updatingId === user.id}
                        onChange={(e) => handleRoleChange(user, e.target.value as ErpRole)}
                        style={{ padding: '5px 8px' }}
                      >
                        <option value="Admin">Admin</option>
                        <option value="Operator">Operator</option>
                        <option value="SuperAdmin">SuperAdmin</option>
                      </select>
                    ) : (
                      <span
                        className="badge"
                        style={{
                          background:
                            user.role === 'SuperAdmin'
                              ? 'rgba(245,158,11,0.25)'
                              : user.role === 'Admin'
                              ? 'rgba(56,189,248,0.2)'
                              : 'rgba(148,163,184,0.2)',
                          color:
                            user.role === 'SuperAdmin'
                              ? '#fcd34d'
                              : user.role === 'Admin'
                              ? '#7dd3fc'
                              : '#cbd5e1',
                        }}
                      >
                        {user.role}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}