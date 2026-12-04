import { CUSTOMERS, LOCATIONS, VEHICLES, VEHICLE_TYPES, type Shipment } from './domain';
import { permits, type User } from './permissions';
import { allowedPatchTargets, nextPendingTask } from './workflow';

export function layout(title: string, body: string) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{font:1rem system-ui;max-width:52rem;margin:3rem auto;padding:0 1rem;color:#19343a}
    form{margin:1rem 0}label{display:block;margin:.7rem 0}button,input,select{font:inherit;padding:.35rem}
    li{margin:.55rem 0}a{color:#006466}</style><main><h1>${title}</h1>${body}</main></html>`;
}
export const loginPage = layout('Shipment sign in', `<form method="post" action="/login">
  <label>Email <input type="email" name="email" required></label>
  <label>Password <input type="password" name="password" required></label><button>Sign in</button></form>`);
function select(label: string, name: string, options: readonly string[]) {
  return `<label>${label} <select name="${name}">${options.map(v => `<option>${v}</option>`).join('')}</select></label>`;
}
export const newShipment = layout('Create shipment', `<form method="post" action="/shipments">
  <label>Reference <input name="reference" required></label>
  ${select('Customer', 'customerId', CUSTOMERS.map(c => c.id))}
  ${select('Vehicle type', 'vehicleType', VEHICLE_TYPES)}
  ${select('Origin', 'origin', LOCATIONS.map(l => l.id))}
  ${select('Destination', 'destination', LOCATIONS.map(l => l.id))}
  <label>Weight (kg) <input type="number" name="weightKg" required></label><button>Create shipment</button></form>`);
export function index(user: User, items: Shipment[]) {
  return layout('Shipments', `<p>${user.tenant} · ${user.role}</p>
    ${permits(user.role, 'create') ? '<a href="/shipments/new">Create shipment</a>' : ''}
    <ul>${items.map(s => `<li><a href="/shipments/${s.shipmentId}">${s.reference}</a> · ${s.status}</li>`).join('')}</ul>`);
}
export function detail(user: User, s: Shipment) {
  const form = (path: string, label: string, fields = '') =>
    `<form method="post" action="/shipments/${s.shipmentId}/${path}">${fields}<button>${label}</button></form>`;
  const controls = [];
  if (s.status === 'CREATED' && permits(user.role, 'assign'))
    controls.push(form('assign', 'Assign vehicle', select('Vehicle', 'vehicleId', VEHICLES.map(v => v.id))));
  const targets = allowedPatchTargets(s.status);
  if (targets.length && permits(user.role, 'status'))
    controls.push(form('status', 'Change status', select('New status', 'status', targets)));
  const task = nextPendingTask(s);
  if (task && permits(user.role, 'complete'))
    controls.push(form('tasks/' + task + '/complete', 'Complete ' + task));
  if (permits(user.role, 'delete')) controls.push(form('delete', 'Delete shipment'));
  return layout(s.reference, `<a href="/shipments">Shipments</a><p aria-label="Shipment status">${s.status}</p>
    <ol>${s.tasks.map(t => `<li>${t.type} · ${t.status}</li>`).join('')}</ol>${controls.join('')}`);
}
