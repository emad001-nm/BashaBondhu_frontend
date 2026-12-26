import { Activity, Bell, CalendarDays, ChartNoAxesColumn, CircleAlert, LayoutDashboard, MapPinned, UserRound, Users, Waypoints } from 'lucide-react'
import type { RoleWorkspaceNavigation } from '../shared/navigation'

export const regionalOperatorWorkspace: RoleWorkspaceNavigation = {title:'Regional operator',groups:[
  {label:'OVERVIEW',items:[{key:'overview',label:'Overview',icon:<LayoutDashboard size={17}/>}]},
  {label:'REGIONAL OPERATIONS',items:[
    {key:'locations',label:'Assigned locations',icon:<MapPinned size={17}/>},
    {key:'bookings',label:'Regional bookings',icon:<CalendarDays size={17}/>},
    {key:'providers',label:'Regional providers',icon:<Users size={17}/>},
    {key:'coverage',label:'Coverage management',icon:<Waypoints size={17}/>},
    {key:'demand',label:'Service demand',icon:<ChartNoAxesColumn size={17}/>},
    {key:'complaints',label:'Regional complaints',icon:<CircleAlert size={17}/>},
    {key:'availability',label:'Provider availability',icon:<Activity size={17}/>},
    {key:'reports',label:'Performance reports',icon:<ChartNoAxesColumn size={17}/>},
    {key:'escalations',label:'Escalations',icon:<CircleAlert size={17}/>},
    {key:'notifications',label:'Notifications',icon:<Bell size={17}/>},
  ]},
  {label:'ACCOUNT',items:[{key:'profile',label:'Profile settings',icon:<UserRound size={17}/>}]},
]}
