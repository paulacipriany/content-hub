ALTER POLICY "Users can view own notifications"
ON public.notifications TO authenticated
USING ((select auth.uid()) = user_id);

ALTER POLICY "Project members can create notifications"
ON public.notifications TO authenticated
WITH CHECK (
  (
    content_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.contents c
      WHERE c.id = content_id
        AND public.has_project_access((select auth.uid()), c.project_id)
        AND public.has_project_access(user_id, c.project_id)
    )
  )
  OR (content_id IS NULL AND (select auth.uid()) = user_id)
);

ALTER POLICY "Users can mark own notifications as read"
ON public.notifications TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "Users can delete own notifications"
ON public.notifications TO authenticated
USING ((select auth.uid()) = user_id);