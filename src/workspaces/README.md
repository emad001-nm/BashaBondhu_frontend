# Role workspace packages

Each role has its own UI entry folder. `App.tsx` maps URL prefixes to those entry points. Shared shell, navigation primitives and account/session behavior live under `shared`; role-specific navigation and screens stay under the matching role folder.

```text
src/workspaces/
  shared/                 dashboard shell and shared workspace types
  customer/               customer dashboard entry
  provider/               provider dashboard entry and provider modules
  service-manager/        service manager dashboard entry and modules
  regional-operator/      regional operator dashboard entry and modules
  support-agent/          support dashboard entry and modules
  admin/                  admin dashboard entry
```

## Role ownership

| Role | Entry | URL | Role-owned navigation or screens |
| --- | --- | --- | --- |
| Customer | `customer/index.ts` | `/customer` | `pages/customer/` is exported through this entry |
| Provider | `provider/index.tsx` | `/provider` | `provider/navigation.tsx`, provider sections in `UnifiedLoginPage.tsx` |
| Service manager | `service-manager/index.tsx` | `/service-manager` | `service-manager/navigation.tsx`, `overview.tsx`, `overview.css` |
| Regional operator | `regional-operator/index.tsx` | `/regional-operator` | `regional-operator/navigation.tsx` |
| Support agent | `support-agent/index.tsx` | `/support` | `support-agent/navigation.tsx` |
| Admin | `admin/index.ts` | `/admin` | Admin screens under `pages/admin/` are exported through this entry |

`shared/roles.ts` owns the role list and canonical landing path. `shared/navigation.ts` composes navigation for the four team workspaces. Keep role permissions enforced by the backend; a frontend entry or hidden menu item is not an access control boundary.

When adding a role screen, place it with its role, export it through that role's entry, and add navigation only in that role's navigation module. Put cross-role UI in `shared/` only when at least two role workspaces use it. Keep domain behavior and API validation in the backend capability module that owns that resource.
