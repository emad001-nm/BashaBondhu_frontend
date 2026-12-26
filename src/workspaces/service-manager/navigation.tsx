import { Activity, Bell, BriefcaseBusiness, CalendarDays, ChartNoAxesColumn, CircleDollarSign, FileClock, FileText, LayoutDashboard, MapPinned, MessageSquareWarning, Percent, Settings2, ShieldCheck, UserRound, Users, WalletCards } from 'lucide-react'
import type { RoleWorkspaceNavigation } from '../shared/navigation'

export const serviceManagerWorkspace: RoleWorkspaceNavigation = {title:'Service manager',groups:[
  {label:'OVERVIEW',items:[{key:'overview',label:'Overview',icon:<LayoutDashboard size={17}/>}]},
  {label:'OPERATIONS',items:[
    {key:'bookings',label:'Booking management',icon:<CalendarDays size={17}/>},
    {key:'providers',label:'Provider management',icon:<Users size={17}/>},
    {key:'customers',label:'Customer management',icon:<UserRound size={17}/>},
    {key:'categories',label:'Service categories',icon:<BriefcaseBusiness size={17}/>},
    {key:'services',label:'Service management',icon:<Settings2 size={17}/>},
    {key:'pricing',label:'Pricing management',icon:<CircleDollarSign size={17}/>},
    {key:'quotations',label:'Quotation monitoring',icon:<FileText size={17}/>},
    {key:'service-areas',label:'Service area management',icon:<MapPinned size={17}/>},
    {key:'schedule',label:'Schedule management',icon:<FileClock size={17}/>},
    {key:'complaints',label:'Complaint management',icon:<MessageSquareWarning size={17}/>},
    {key:'refunds',label:'Refund review',icon:<WalletCards size={17}/>},
  ]},
  {label:'INSIGHTS & CONTROL',items:[
    {key:'performance',label:'Provider performance',icon:<Activity size={17}/>},
    {key:'revenue',label:'Revenue reports',icon:<ChartNoAxesColumn size={17}/>},
    {key:'promotions',label:'Promotion management',icon:<Percent size={17}/>},
    {key:'notifications',label:'Notifications',icon:<Bell size={17}/>},
    {key:'audit',label:'Audit history',icon:<ShieldCheck size={17}/>},
  ]},
  {label:'ACCOUNT',items:[{key:'profile',label:'Profile settings',icon:<UserRound size={17}/>}]},
]}
