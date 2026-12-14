import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  DashboardPage,
  ErpProfile,
  InventoryItem,
  PersonnelRecord,
  WorkOrder,
} from '../types/erp';
import OverviewPage from './pages/OverviewPage';
import ProductionPage from './pages/ProductionPage';
import InventoryPage from './pages/InventoryPage';
import PersonnelPage from './pages/PersonnelPage';
import UserAccessPage from './pages/UserAccessPage';

const NAV_ITEMS: { id: DashboardPage; label: string; subtitle: string }[] = [
  { id: 'overview', label: 'Command Overview', subtitle: 'Plant KPIs & Alerts' },
  { id: 'production', label: 'Production & WOs', subtitle: 'Shop-Floor Dispatch' },
  { id: 'inventory', label: 'Inventory & MRO', subtitle: 'Materials & Spare Parts' },
  { id: 'personnel', label: 'Workforce Directory', subtitle: 'Staff, Shifts & Contacts' },
  { id: 'users', label: 'Access & Roles', subtitle: 'SuperAdmin & RBAC' },
];

export default function Dashboard({ user }: { user: User }) {
  const [activePage, setActivePage] = useState<DashboardPage>('overview');
  const [profile, setProfile] = useState<ErpProfile | null>(null);
  const [profiles, setProfiles] = useState<ErpProfile[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [personnel, setPersonnel] = useState<PersonnelRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadErpData = useCallback(async () => {
    const [profileRes, allProfilesRes, invRes, woRes, persRes] = await Promise.all([
      supabase.from('erp_profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('erp_profiles').select('*').order('created_at', { ascending: true }),
      supabase.from('erp_inventory').select('*').order('sku', { ascending: true }),
      supabase.from('erp_work_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('erp_personnel').select('*').order('created_at', { ascending: false }),
    ]);

    if (profileRes.data) {
      setProfile(profileRes.data as ErpProfile);
    } else {
      // Fallback profile if first-time login is still syncing
      const isRoot = user.email === 'superadmin@nexis.erp';
      setProfile({
        id: user.id,
        username: isRoot ? 'SuperAdmin' : user.email?.split('@')[0] || 'User',
        email: user.email || '',
        full_name: isRoot ? 'Plant Super Administrator' : 'Nexis User',
        role: isRoot ? 'SuperAdmin' : 'Operator',
        department: 'Plant Operations',
        is_active: true,
      });
    }

    setProfiles((allProfilesRes.data as ErpProfile[]) || []);
    setInventory((invRes.data as InventoryItem[]) || []);
    setWorkOrders((woRes.data as WorkOrder[]) || []);
    setPersonnel((persRes.data as PersonnelRecord[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadErpData();
  }, [loadErpData]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (loading || !profile) {
    return (
      <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Initializing Nexis ERP telemetry...</p>
      </main>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage)!;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', flexWrap: 'wrap' }}>
      {/* Left Industrial Navigation Rail */}
      <aside
        style={{
          width: 250,
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderRight: '1px solid var(--border)',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 7,
                background: 'var(--accent)',
                color: 'var(--accent-text)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
              }}
            >
              NX
            </div>
            <div>
              <div style={{ fontWeight: 800, letterSpacing: '0.03em' }}>NEXIS ERP</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>v2.6 Industrial Suite</div>
            </div>
          </div>

          {/* Multi-Page Sidebar Links */}
          <nav style={{ display: 'grid', gap: 6 }}>
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActivePage(item.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    background: active ? 'rgba(245, 158, 11, 0.14)' : 'transparent',
                    borderColor: active ? 'var(--accent)' : 'transparent',
                  }}
                >
                  <div style={{ fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text-primary)' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{item.subtitle}</div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Operator / Role Badge + Sign Out */}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 24 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{profile.username}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '4px 0 12px 0' }}>
            <span
              className="badge"
              style={{
                background:
                  profile.role === 'SuperAdmin'
                    ? 'rgba(245, 158, 11, 0.25)'
                    : profile.role === 'Admin'
                    ? 'rgba(56, 189, 248, 0.2)'
                    : 'rgba(148, 163, 184, 0.2)',
                color:
                  profile.role === 'SuperAdmin'
                    ? '#fcd34d'
                    : profile.role === 'Admin'
                    ? '#7dd3fc'
                    : '#cbd5e1',
              }}
            >
              {profile.role}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{profile.department}</span>
          </div>
          <button onClick={handleSignOut} style={{ width: '100%' }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div style={{ flex: 1, minWidth: 300, padding: '24px 28px' }}>
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 22,
            paddingBottom: 14,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '1.45rem' }}>{currentNav.label}</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{currentNav.subtitle}</span>
          </div>
          <button onClick={loadErpData} style={{ fontSize: '0.82rem' }}>
            ↻ Sync Live Data
          </button>
        </header>

        {activePage === 'overview' && (
          <OverviewPage
            profile={profile}
            inventory={inventory}
            workOrders={workOrders}
            personnel={personnel}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'production' && (
          <ProductionPage role={profile.role} workOrders={workOrders} onRefresh={loadErpData} />
        )}
        {activePage === 'inventory' && (
          <InventoryPage role={profile.role} inventory={inventory} onRefresh={loadErpData} />
        )}
        {activePage === 'personnel' && (
          <PersonnelPage role={profile.role} personnel={personnel} onRefresh={loadErpData} />
        )}
        {activePage === 'users' && (
          <UserAccessPage currentProfile={profile} profiles={profiles} onRefresh={loadErpData} />
        )}
      </div>
    </div>
  );
}