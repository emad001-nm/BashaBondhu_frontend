import { AlertTriangle, BellRing, CalendarClock, ClipboardList, CreditCard, Headphones, LayoutDashboard, ListChecks, MessageSquareText, UserRound, Users } from 'lucide-react'
import type { RoleWorkspaceNavigation } from '../shared/navigation'

export const supportAgentWorkspace: RoleWorkspaceNavigation = {title:'Support agent',groups:[
  {label:'OVERVIEW',items:[{key:'overview',label:'Overview',icon:<LayoutDashboard size={17}/>} ]},
  {label:'SUPPORT QUEUE',items:[
    {key:'assigned-tickets',label:'Assigned tickets',icon:<ListChecks size={17}/>},
    {key:'all-tickets',label:'All authorized tickets',icon:<Headphones size={17}/>},
    {key:'customer-complaints',label:'Customer complaints',icon:<Users size={17}/>},
    {key:'provider-complaints',label:'Provider complaints',icon:<AlertTriangle size={17}/>},
    {key:'booking-issues',label:'Booking issues',icon:<CalendarClock size={17}/>},
    {key:'payment-issues',label:'Payment issues',icon:<CreditCard size={17}/>},
    {key:'disputes',label:'Disputes',icon:<ClipboardList size={17}/>},
    {key:'escalations',label:'Escalations',icon:<AlertTriangle size={17}/>},
    {key:'communication-history',label:'Communication history',icon:<MessageSquareText size={17}/>},
  ]},
  {label:'ACCOUNT',items:[{key:'notifications',label:'Notifications',icon:<BellRing size={17}/>},{key:'profile',label:'Profile settings',icon:<UserRound size={17}/>}]},
]}
