import type { DashboardPage, ErpProfile, InventoryItem, PersonnelRecord, WorkOrder } from '../../types/erp';

interface Props {
  profile: ErpProfile;
  inventory: InventoryItem[];
  workOrders: WorkOrder[];
  personnel: PersonnelRecord[];
  onNavigate: (page: DashboardPage) => void;
}

export default function OverviewPage({ profile, inventory, workOrders, personnel, onNavigate }: Props) {
  const lowStockItems = inventory.filter((i) => Number(i.quantity) <= Number(i.min_stock));
  const totalInventoryValue = inventory.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_cost),
    0
  );
  const activeOrders = workOrders.filter((w) => w.status === 'In Progress' || w.status === 'Queued');
  const criticalOrders = workOrders.filter((w) => w.priority === 'Critical' && w.status !== 'Completed');

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        <div className="card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>ACTIVE WORK ORDERS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, margin: '6px 0' }}>{activeOrders.length}</div>
          <div style={{ fontSize: '0.8rem', color: criticalOrders.length > 0 ? '#fca5a5' : '#6ee7b7' }}>
            {criticalOrders.length} Critical priority on floor
          </div>
        </div>

        <div className="card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>INVENTORY VALUATION</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, margin: '6px 0' }}>
            ₹{totalInventoryValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Across {inventory.length} tracked SKUs
          </div>
        </div>

        <div className="card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>LOW-STOCK ALERTS</div>
          <div
            style={{
              fontSize: '1.8rem',
              fontWeight: 700,
              margin: '6px 0',
              color: lowStockItems.length > 0 ? 'var(--accent)' : 'var(--success)',
            }}
          >
            {lowStockItems.length}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {lowStockItems.length > 0 ? 'Items at or below reorder threshold' : 'All stock levels healthy'}
          </div>
        </div>

        <div className="card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>REGISTERED WORKFORCE</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 700, margin: '6px 0' }}>{personnel.length}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Logged in as <strong>{profile.role}</strong>
          </div>
        </div>
      </div>

      {/* Two-Column Operational Snapshot */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Low-Stock Reorder Watchlist</h3>
            <button onClick={() => onNavigate('inventory')} style={{ padding: '4px 10px', fontSize: '0.8rem' }}>
              Open Inventory →
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No items below minimum stock threshold.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 10,
                    background: 'var(--bg-card)',
                    borderRadius: 6,
                    borderLeft: '3px solid var(--accent)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.item_name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      SKU: {item.sku} • Zone: {item.warehouse_zone}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: 'var(--accent)', fontWeight: 700 }}>
                      {item.quantity} {item.unit}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min: {item.min_stock}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Active Shop-Floor Schedule</h3>
            <button onClick={() => onNavigate('production')} style={{ padding: '4px 10px', fontSize: '0.8rem' }}>
              Production Board →
            </button>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {workOrders.slice(0, 4).map((wo) => (
              <div
                key={wo.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 10,
                  background: 'var(--bg-card)',
                  borderRadius: 6,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {wo.wo_number} — {wo.product_line}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Machine: {wo.machine_unit} • Qty: {wo.target_qty} units
                  </div>
                </div>
                <span
                  className="badge"
                  style={{
                    background:
                      wo.status === 'Completed'
                        ? 'rgba(16,185,129,0.2)'
                        : wo.status === 'QC Hold'
                        ? 'rgba(239,68,68,0.2)'
                        : 'rgba(245,158,11,0.2)',
                    color:
                      wo.status === 'Completed'
                        ? '#6ee7b7'
                        : wo.status === 'QC Hold'
                        ? '#fca5a5'
                        : '#fcd34d',
                  }}
                >
                  {wo.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}