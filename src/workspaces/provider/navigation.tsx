import { Activity, BellRing, CalendarClock, CalendarDays, ChartNoAxesColumn, CircleDollarSign, ClipboardList, FileText, Headphones, Images, LayoutDashboard, MapPinned, Receipt, Settings, ShieldCheck, Star, UserRound, Wallet, Wrench } from 'lucide-react'
import type { RoleWorkspaceNavigation, WorkspaceNavItem } from '../shared/navigation'

const items: WorkspaceNavItem[] = [
  {key:'overview',label:'Overview',icon:<LayoutDashboard size={17}/>},
  {key:'profile',label:'My Profile',icon:<UserRound size={17}/>},
  {key:'verification',label:'Verification Center',icon:<ShieldCheck size={17}/>},
  {key:'skills',label:'My Skills and Services',icon:<Wrench size={17}/>},
  {key:'areas',label:'Service Areas',icon:<MapPinned size={17}/>},
  {key:'requests',label:'Job Requests',icon:<ClipboardList size={17}/>},
  {key:'bookings',label:'My Bookings',icon:<CalendarDays size={17}/>},
  {key:'active-jobs',label:'Active Jobs',icon:<Activity size={17}/>},
  {key:'quotations',label:'Quotations',icon:<FileText size={17}/>},
  {key:'schedule',label:'Schedule and Availability',icon:<CalendarClock size={17}/>},
  {key:'portfolio',label:'Portfolio',icon:<Images size={17}/>},
  {key:'earnings',label:'Earnings',icon:<CircleDollarSign size={17}/>},
  {key:'transactions',label:'Transactions',icon:<Receipt size={17}/>},
  {key:'payouts',label:'Payout Requests',icon:<Wallet size={17}/>},
  {key:'reviews',label:'Reviews and Ratings',icon:<Star size={17}/>},
  {key:'performance',label:'Performance',icon:<ChartNoAxesColumn size={17}/>},
  {key:'notifications',label:'Notifications',icon:<BellRing size={17}/>},
  {key:'support',label:'Support Tickets',icon:<Headphones size={17}/>},
  {key:'settings',label:'Account Settings',icon:<Settings size={17}/>},
]
const group = (label:string, keys:string[]) => ({label,items:items.filter(item=>keys.includes(item.key))})
export const providerWorkspace: RoleWorkspaceNavigation = {title:'Provider',groups:[
  group('OVERVIEW',['overview']),
  group('PROFILE & SERVICES',['profile','verification','skills','areas','portfolio']),
  group('WORK',['requests','bookings','active-jobs','quotations','schedule']),
  group('FINANCE & ACCOUNT',['earnings','transactions','payouts','reviews','performance','notifications','support','settings']),
]}
