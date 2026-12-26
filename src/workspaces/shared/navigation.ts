import type { ReactNode } from 'react'
import type { Role } from '../../api'
import { providerWorkspace } from '../provider/navigation'
import { serviceManagerWorkspace } from '../service-manager/navigation'
import { regionalOperatorWorkspace } from '../regional-operator/navigation'
import { supportAgentWorkspace } from '../support-agent/navigation'

export type RoleWorkspaceKey = Exclude<Role, 'CUSTOMER' | 'ADMIN'>
export type WorkspaceNavItem = { key: string; label: string; icon: ReactNode }
export type WorkspaceNavGroup = { label: string; items: WorkspaceNavItem[] }
export type RoleWorkspaceNavigation = { title: string; groups: WorkspaceNavGroup[] }

export const roleWorkspaceNavigation: Record<RoleWorkspaceKey, RoleWorkspaceNavigation> = {
  PROVIDER: providerWorkspace,
  SERVICE_MANAGER: serviceManagerWorkspace,
  REGIONAL_OPERATOR: regionalOperatorWorkspace,
  SUPPORT_AGENT: supportAgentWorkspace,
}
