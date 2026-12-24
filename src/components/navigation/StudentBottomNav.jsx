import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, ClipboardList, Home, ShoppingBag, User } from 'lucide-react'
import { SpotlightNav } from '../ui/spotlight-button'
import { useStudentUnreadUpdates } from '../../hooks/useStudentUnreadUpdates'

const TABS = [
  { id: 'home', label: 'בית', path: '/student', icon: Home },
  { id: 'shop', label: 'חנות', path: '/student/shop', icon: ShoppingBag },
  { id: 'missions', label: 'משימות', path: '/student/missions', icon: ClipboardList },
  { id: 'profile', label: 'פרופיל', path: '/student/profile', icon: User },
  { id: 'updates', label: 'עדכונים', path: '/student/updates', icon: Bell },
]

function activeIndexFromPath(pathname) {
  const index = TABS.findIndex(
    (tab) => tab.path !== '/student' && pathname.startsWith(tab.path),
  )
  return index === -1 ? 0 : index
}

function UpdatesBadge({ count }) {
  if (!count) return null
  const label = count > 9 ? '9+' : String(count)
  return (
    <span className="absolute -top-1 -right-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-0.5 text-[8px] font-bold leading-none text-white">
      {label}
    </span>
  )
}

export default function StudentBottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const unread = useStudentUnreadUpdates()
  const activeIndex = activeIndexFromPath(pathname)
  const items = TABS.map((tab) => (
    tab.id === 'updates' ? { ...tab, badge: <UpdatesBadge count={unread} /> } : tab
  ))

  return (
    <div
      className="student-bottom-nav pointer-events-none fixed bottom-0 left-1/2 z-[100] w-[390px] max-w-full -translate-x-1/2 px-3 pb-[max(18px,env(safe-area-inset-bottom))]"
      style={{ fontFamily: 'Heebo, sans-serif' }}
    >
      <div className="pointer-events-auto">
        <SpotlightNav
          items={items}
          activeIndex={activeIndex}
          label="תפריט תלמיד"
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
