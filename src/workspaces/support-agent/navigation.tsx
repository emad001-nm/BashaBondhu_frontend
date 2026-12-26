import { BellRing, ClipboardList, Headphones, LayoutDashboard, UserRound, Users } from 'lucide-react'
import type { RoleWorkspaceNavigation } from '../shared/navigation'

export const supportAgentWorkspace: RoleWorkspaceNavigation = {title:'Support agent',groups:[
  {label:'OVERVIEW',items:[{key:'overview',label:'Dashboard',icon:<LayoutDashboard size={17}/>}]},
  {label:'OPERATIONS',items:[{key:'tickets',label:'Support tickets',icon:<Headphones size={17}/>},{key:'customers',label:'Customers',icon:<Users size={17}/>},{key:'disputes',label:'Complaints and disputes',icon:<ClipboardList size={17}/>},{key:'notifications',label:'Notifications',icon:<BellRing size={17}/>},{key:'profile',label:'Profile settings',icon:<UserRound size={17}/>}]},
]}
