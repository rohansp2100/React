import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import type { ErpRole, WorkOrder } from '../../types/erp';

interface Props {
  role: ErpRole;
  workOrders: WorkOrder[];
  onRefresh: () => Promise<void>;
}

export default function ProductionPage({ role, workOrders, onRefresh }: Props) {
  const canManage = role === 'SuperAdmin' || role === 'Admin';
  const [woNumber, setWoNumber] = useState('');
  const [productLine, setProductLine] = useState('');
  const [machineUnit, setMachineUnit] = useState('CNC-Mill-04');
  const [targetQty, setTargetQty] = useState('100');
  const [priority, setPriority] = useState<'Critical' | 'High' | 'Normal'>('Normal');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setError(null);
    setSaving(true);

    const { error: insertError } = await supabase.from('erp_work_orders').insert([
      {
        wo_number: woNumber.trim().toUpperCase(),
        product_line: productLine.trim(),
        machine_unit: machineUnit.trim(),
        target_qty: Number(targetQty),
        priority,
        status: 'Queued',
        due_date: dueDate,
      },
    ]);

    if (insertError) setError(insertError.message);
    else {
      setWoNumber('');
      setProductLine('');
      await onRefresh();
    }
    setSaving(false);
  };

  const handleStatusChange = async (id: string, nextStatus: WorkOrder['status']) => {
    setError(null);
    const { error: updateError } = await supabase
      .from('erp_work_orders')
      .update({ status: nextStatus })
      .eq('id', id);

    if (updateError) setError(updateError.message);
    else await onRefresh();
  };

  const handleDelete = async (id: string) => {
    if (!canManage) return;
    const { error: delError } = await supabase.from('erp_work_orders').delete().eq('id', id);
    if (delError) setError(delError.message);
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
          onSubmit={handleCreate}
          className="card"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10 }}
        >
          <input
            type="text"
            placeholder="WO # (e.g. WO-2026-084)"
            value={woNumber}
            onChange={(e) => setWoNumber(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Product / Assembly Line"
            value={productLine}
            onChange={(e) => setProductLine(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="Machine Cell"
            value={machineUnit}
            onChange={(e) => setMachineUnit(e.target.value)}
            required
          />
          <input
            type="number"
            min={1}
            placeholder="Target Qty"
            value={targetQty}
            onChange={(e) => setTargetQty(e.target.value)}
            required
          />
          <select value={priority} onChange={(e) => setPriority(e.target.value as WorkOrder['priority'])}>
            <option value="Normal">Normal Priority</option>
            <option value="High">High Priority</option>
            <option value="Critical">Critical Priority</option>
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Dispatching...' : '+ Dispatch WO'}
          </button>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Work Order</th>
              <th>Product Line</th>
              <th>Machine</th>
              <th>Target Qty</th>
              <th>Priority</th>
              <th>Due Date</th>
              <th>Floor Status</th>
              {canManage && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {workOrders.map((wo) => (
              <tr key={wo.id}>
                <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{wo.wo_number}</td>
                <td>{wo.product_line}</td>
                <td>{wo.machine_unit}</td>
                <td>{wo.target_qty} units</td>
                <td>
                  <span
                    className="badge"
                    style={{
                      background:
                        wo.priority === 'Critical'
                          ? 'rgba(239,68,68,0.2)'
                          : wo.priority === 'High'
                          ? 'rgba(245,158,11,0.2)'
                          : 'rgba(148,163,184,0.2)',
                      color:
                        wo.priority === 'Critical'
                          ? '#fca5a5'
                          : wo.priority === 'High'
                          ? '#fcd34d'
                          : '#cbd5e1',
                    }}
                  >
                    {wo.priority}
                  </span>
                </td>
                <td>{wo.due_date}</td>
                <td>
                  <select
                    value={wo.status}
                    onChange={(e) => handleStatusChange(wo.id, e.target.value as WorkOrder['status'])}
                    style={{ padding: '5px 8px', fontSize: '0.83rem' }}
                  >
                    <option value="Queued">Queued</option>
                    <option value="In Progress">In Progress</option>
                    <option value="QC Hold">QC Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </td>
                {canManage && (
                  <td>
                    <button onClick={() => handleDelete(wo.id)} className="btn-danger" style={{ padding: '5px 10px' }}>
                      Delete
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}