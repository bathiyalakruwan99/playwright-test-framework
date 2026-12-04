# Shipment permissions

Each fictional tenant (`acme-freight` and `blue-river-logistics`) has one account per role.
Sign in at `/login` using `<role>@<tenant>.example.test` and `DEMO_PASSWORD` (default `demo-password`).
An opaque HTTP-only, same-site session cookie selects both tenant and role. Sessions and shipments live in memory until the server stops.

| Shipment action | Admin | Dispatcher | Viewer |
| --- | --- | --- | --- |
| List | Allow | Allow | Allow |
| Read details | Allow | Allow | Allow |
| Create | Allow | Allow | Deny |
| Assign vehicle | Allow | Allow | Deny |
| Change status | Allow | Allow | Deny |
| Complete journey task | Allow | Allow | Deny |
| Delete | Allow | Deny | Deny |

The matrix applies within the signed-in user's tenant. A denied action returns HTTP 403 with code `FORBIDDEN`. Pages omit unavailable controls. Both the API and direct page URLs return HTTP 404 and `NOT_FOUND` for unknown or foreign shipment IDs, even for admins. The list contains only the user's tenant. Anonymous shipment requests return HTTP 401 and `UNAUTHORIZED`.

## Workflow

New shipments start in CREATED. The table lists all legal commands that change shipment status.

| From | Command | To |
| --- | --- | --- |
| CREATED | Assign a compatible vehicle with enough capacity | ASSIGNED |
| CREATED, ASSIGNED, ROUTE_PLANNED | PATCH status | CANCELLED |
| ASSIGNED | PATCH status | ROUTE_PLANNED |
| ROUTE_PLANNED | PATCH status | IN_TRANSIT |
| IN_TRANSIT | Complete LOADING, TRANSIT, UNLOADING in order | DELIVERED on the final task |
| DELIVERED | PATCH status | CLOSED |

Every other PATCH between these statuses, including a self-transition, returns 409 `ILLEGAL_TRANSITION` on field `status`.
Assignment outside CREATED also returns 409 `ILLEGAL_TRANSITION`. Task completion outside IN_TRANSIT returns 409 `NOT_IN_TRANSIT`.
Within IN_TRANSIT, out-of-order and repeated tasks return 409 `TASK_OUT_OF_ORDER` and `TASK_ALREADY_DONE` respectively. CLOSED and CANCELLED are terminal.
