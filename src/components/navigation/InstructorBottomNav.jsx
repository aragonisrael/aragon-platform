import { useLocation, useNavigate } from 'react-router-dom'
import {
  Calendar,
  Home,
  ListChecks,
  Trophy,
  Users,
} from 'lucide-react'
import { SpotlightNav } from '../ui/spotlight-button'

const TABS = [
  { id: 'home', label: 'בית', path: '/instructor', icon: Home },
  { id: 'tasks', label: 'משימות', path: '/instructor/tasks', icon: ListChecks },
  { id: 'groups', label: 'קבוצות', path: '/instructor/groups', icon: Users },
  { id: 'benefits', label: 'הטבות', path: '/instructor/benefits', icon: Trophy },
  { id: 'schedule', label: 'לו"ז', path: '/instructor/schedule', icon: Calendar },
]

function activeIndexFromPath(pathname) {
  if (pathname.startsWith('/instructor/updates') || pathname.startsWith('/instructor/profile')) {
    return -1
  }
  const index = TABS.findIndex(
    (tab) => tab.path !== '/instructor' && pathname.startsWith(tab.path),
  )
  return index === -1 ? 0 : index
}

export default function InstructorBottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activeIndex = activeIndexFromPath(pathname)

  return (
    <div className="pointer-events-none fixed bottom-0 left-1/2 z-[100] w-[390px] max-w-full -translate-x-1/2 px-3 pb-[max(24px,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto">
        <SpotlightNav
          items={TABS}
          activeIndex={activeIndex}
          onChange={(index) => {
            const next = TABS[index]
            if (!next || pathname === next.path) return
            navigate(next.path)
          }}
        />
      </div>
    </div>
  )
}
