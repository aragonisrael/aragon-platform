-- מאפשר למדריך למחוק תלמידים (role = student)
-- אדמין / management ממשיכים למחוק כל משתמש
-- הרץ עם Role = postgres ב-SQL Editor

DROP POLICY IF EXISTS "users_admin_delete" ON public.users;
DROP POLICY IF EXISTS "users_staff_delete" ON public.users;
DROP POLICY IF EXISTS "users_instructor_delete_students" ON public.users;

CREATE POLICY "users_staff_delete"
ON public.users FOR DELETE TO authenticated
USING (
  public.is_staff_management() = true
  OR (
    public.is_staff_instructor() = true
    AND role = 'student'
  )
);

-- בדיקה
SELECT policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'users'
  AND cmd = 'DELETE';
