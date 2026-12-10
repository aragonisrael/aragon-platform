import { Outlet } from 'react-router-dom'
import InstructorBottomNav from '../../components/navigation/InstructorBottomNav'

export default function InstructorShell() {
  return (
    <>
      <Outlet />
      <InstructorBottomNav />
    </>
  )
}
