import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { savePostLoginPath } from '../utils/studentWorlds';
import { AragonLoaderOverlay } from './ui/aragon-word-loader';
import { safeStudentNext } from '../utils/authStorage';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  // בזמן שהמערכת בודקת בטעינה ראשונית אם יש משתמש שמור בסשן
  if (loading) {
    return <AragonLoaderOverlay visible />;
  }

  // 1. אם המשתמש בכלל לא מחובר - זרוק אותו למסך הלוגין הראשי
  if (!user) {
    savePostLoginPath(`${location.pathname}${location.search}`);
    const next = safeStudentNext(location.pathname);
    return <Navigate to={next ? `/?next=${encodeURIComponent(next)}` : '/'} replace />;
  }

  // 2. אם המשתמש מחובר, אך התפקיד שלו לא מורשה לגשת לדף הזה (למשל תלמיד שמנסה להיכנס לאדמין)
  if (allowedRoles && !allowedRoles.includes(role)) {
    // ננתב אותו לדף הבית החוקי שלו לפי התפקיד שלו
    if (role === 'admin') return <Navigate to="/admin" replace />;
    if (role === 'logistics') return <Navigate to="/admin/logistics" replace />;
    if (role === 'management') return <Navigate to="/management" replace />;
    if (role === 'instructor' || role === 'temp_instructor') return <Navigate to="/instructor" replace />;
    if (role === 'unicorn') return <Navigate to="/unicorn" replace />;
    if (role === 'unicorn_student') return <Navigate to="/unicorn/home" replace />;
    return <Navigate to="/student" replace />;
  }

  // 3. הכול תקין? תן לו להיכנס לדף החופשי
  return children;
}
