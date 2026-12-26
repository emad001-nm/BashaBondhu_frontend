import type { Role } from '../../api'

export const workspaceRoles = [
  'CUSTOMER',
  'PROVIDER',
  'SERVICE_MANAGER',
  'REGIONAL_OPERATOR',
  'SUPPORT_AGENT',
  'ADMIN',
] as const satisfies readonly Role[]

export type WorkspaceRole = (typeof workspaceRoles)[number]

/** Canonical client routes used after authentication and for role redirects. */
export const workspacePathByRole: Record<Role, string> = {
  CUSTOMER: '/customer',
  PROVIDER: '/provider',
  SERVICE_MANAGER: '/service-manager',
  REGIONAL_OPERATOR: '/regional-operator',
  SUPPORT_AGENT: '/support',
  ADMIN: '/admin',
}

export function workspacePathForRole(role: Role): string {
  return workspacePathByRole[role]
}
