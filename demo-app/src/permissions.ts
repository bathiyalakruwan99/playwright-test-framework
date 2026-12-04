export const tenants = ['acme-freight', 'blue-river-logistics'] as const;
export const roles = ['admin', 'dispatcher', 'viewer'] as const;
export type Role = typeof roles[number];
export type Action = 'create' | 'assign' | 'status' | 'complete' | 'delete' | 'list' | 'read';
export interface User { role: Role; tenant: typeof tenants[number] }
export function permits(role: Role, action: Action) {
  if (action === 'list' || action === 'read') return true;
  if (action === 'delete') return role === 'admin';
  return role !== 'viewer';
}
export const users = new Map<string, User>();
for (const tenant of tenants)
  for (const role of roles) users.set(`${role}@${tenant}.example.test`, { role, tenant });
