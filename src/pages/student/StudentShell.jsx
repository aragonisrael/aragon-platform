import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import StudentBottomNav from '../../components/navigation/StudentBottomNav'
import { AragonLoaderOverlay } from '../../components/ui/aragon-word-loader'
import { consumeAragonEntryLoader } from '../../utils/aragonLoader'

const TRANSITION_MS = 900
const ENTRY_MS = 1050

export default function StudentShell() {
  const { pathname } = useLocation()
  const [showLoader, setShowLoader] = useState(true)
  const isFirstPath = useRef(true)
  const loaderTimer = useRef(0)

  useEffect(() => {
    const isEntry = isFirstPath.current
    if (isFirstPath.current) {
      isFirstPath.current = false
      consumeAragonEntryLoader()
    }

    setShowLoader(true)
    window.clearTimeout(loaderTimer.current)
    loaderTimer.current = window.setTimeout(() => {
      setShowLoader(false)
    }, isEntry ? ENTRY_MS : TRANSITION_MS)

    return () => window.clearTimeout(loaderTimer.current)
  }, [pathname])

  return (
    <>
      <AragonLoaderOverlay visible={showLoader} />
      <Outlet />
      <StudentBottomNav />
    </>
  )
}
