export type ErpRole = 'SuperAdmin' | 'Admin' | 'Operator';

export type DashboardPage =
  | 'overview'
  | 'production'
  | 'inventory'
  | 'personnel'
  | 'users';

export interface ErpProfile {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: ErpRole;
  department: string;
  is_active: boolean;
}

export interface InventoryItem {
  id: string;
  sku: string;
  item_name: string;
  category: 'Raw Material' | 'Spare Part' | 'Consumable' | 'Finished Good';
  quantity: number;
  unit: string;
  min_stock: number;
  unit_cost: number;
  warehouse_zone: string;
}

export interface WorkOrder {
  id: string;
  wo_number: string;
  product_line: string;
  machine_unit: string;
  target_qty: number;
  priority: 'Critical' | 'High' | 'Normal';
  status: 'Queued' | 'In Progress' | 'QC Hold' | 'Completed';
  due_date: string;
}

export interface PersonnelRecord {
  id: string;
  name: string;
  mobile_no: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  shift: string;
  designation: string;
}

// Maps a username (like "SuperAdmin") to an internal email if user types a plain username
export function resolveLoginEmail(identifier: string): string {
  const clean = identifier.trim();
  if (clean.includes('@')) return clean.toLowerCase();
  const slug = clean.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${slug}@nexis.erp`;
}