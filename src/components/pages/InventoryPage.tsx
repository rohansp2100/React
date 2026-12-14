import { useMemo, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import type { ErpRole, InventoryItem } from '../../types/erp';

interface Props {
  role: ErpRole;
  inventory: InventoryItem[];
  onRefresh: () => Promise<void>;
}

export default function InventoryPage({ role, inventory, onRefresh }: Props) {
  const canManage = role === 'SuperAdmin' || role === 'Admin';
  const [sku, setSku] = useState('');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Raw Material');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [minStock, setMinStock] = useState('50');
  const [unitCost, setUnitCost] = useState('');
  const [warehouseZone, setWarehouseZone] = useState('Bay A-1');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (item) =>
        item.sku.toLowerCase().includes(q) ||
        item.item_name.toLowerCase().includes(q) ||
        item.warehouse_zone.toLowerCase().includes(q)
    );
  }, [inventory, search]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setError(null);
    setSaving(true);

    const { error: insertError } = await supabase.from('erp_inventory').insert([
      {
        sku: sku.trim().toUpperCase(),
        item_name: itemName.trim(),
        category,
        quantity: Number(quantity),
        unit: unit.trim(),
        min_stock: Number(minStock),
        unit_cost: Number(unitCost),
        warehouse_zone: warehouseZone.trim(),
      },
    ]);

    if (insertError) setError(insertError.message);
    else {
      setSku('');
      setItemName('');
      setQuantity('');
      setUnitCost('');
      await onRefresh();
    }
    setSaving(false);
  };

  const adjustStock = async (item: InventoryItem, delta: number) => {
    if (!canManage) return;
    const nextQty = Math.max(0, Number(item.quantity) + delta);
    const { error: updateError } = await supabase
      .from('erp_inventory')
      .update({ quantity: nextQty, updated_at: new Date().toISOString() })
      .eq('id', item.id);

    if (updateError) setError(updateError.message);
    else await onRefresh();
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
          onSubmit={handleAdd}
          className="card"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}
        >
          <input type="text" placeholder="SKU (NX-RM-105)" value={sku} onChange={(e) => setSku(e.target.value)} required />
          <input type="text" placeholder="Material / Part Name" value={itemName} onChange={(e) => setItemName(e.target.value)} required />
          <select value={category} onChange={(e) => setCategory(e.target.value as InventoryItem['category'])}>
            <option value="Raw Material">Raw Material</option>
            <option value="Spare Part">Spare Part</option>
            <option value="Consumable">Consumable</option>
            <option value="Finished Good">Finished Good</option>
          </select>
          <input type="number" step="0.01" min={0} placeholder="Qty" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
          <input type="text" placeholder="Unit (kg/pcs)" value={unit} onChange={(e) => setUnit(e.target.value)} required />
          <input type="number" step="0.01" min={0} placeholder="Min Reorder" value={minStock} onChange={(e) => setMinStock(e.target.value)} required />
          <input type="number" step="0.01" min={0} placeholder="Unit Cost (₹)" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} required />
          <input type="text" placeholder="Warehouse Zone" value={warehouseZone} onChange={(e) => setWarehouseZone(e.target.value)} required />
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Adding...' : '+ Add SKU'}
          </button>
        </form>
      )}

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Search SKU, material name, or warehouse bay..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1 }}
        />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{filtered.length} SKUs</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item Description</th>
              <th>Category</th>
              <th>Stock On Hand</th>
              <th>Unit Cost</th>
              <th>Zone</th>
              {canManage && <th>Quick Stock Adjust</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const isLow = Number(item.quantity) <= Number(item.min_stock);
              return (
                <tr key={item.id}>
                  <td style={{ fontWeight: 700, color: 'var(--info)' }}>{item.sku}</td>
                  <td>{item.item_name}</td>
                  <td>{item.category}</td>
                  <td>
                    <span style={{ fontWeight: 700, color: isLow ? 'var(--accent)' : 'var(--success)' }}>
                      {item.quantity} {item.unit}
                    </span>
                    {isLow && (
                      <span
                        className="badge"
                        style={{ marginLeft: 8, background: 'rgba(245,158,11,0.2)', color: '#fcd34d' }}
                      >
                        LOW
                      </span>
                    )}
                  </td>
                  <td>₹{Number(item.unit_cost).toLocaleString('en-IN')}</td>
                  <td>{item.warehouse_zone}</td>
                  {canManage && (
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => adjustStock(item, -10)} style={{ padding: '4px 9px' }}>
                        -10
                      </button>
                      <button onClick={() => adjustStock(item, 10)} style={{ padding: '4px 9px' }}>
                        +10
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}