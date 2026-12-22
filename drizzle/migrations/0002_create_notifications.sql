CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  content_id uuid REFERENCES public.contents(id) ON DELETE CASCADE,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notifications_type_check CHECK (type IN ('status_change', 'new_comment', 'assignee_change', 'task_assigned')),
  CONSTRAINT notifications_title_not_blank CHECK (btrim(title) <> ''),
  CONSTRAINT notifications_message_not_blank CHECK (btrim(message) <> '')
);

CREATE INDEX notifications_user_created_at_idx ON public.notifications (user_id, created_at DESC);
CREATE INDEX notifications_content_id_idx ON public.notifications (content_id);

GRANT SELECT, INSERT, DELETE ON public.notifications TO authenticated;
GRANT UPDATE (read) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Project members can create notifications"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (
  (
    content_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.contents c
      WHERE c.id = content_id
        AND public.has_project_access(auth.uid(), c.project_id)
        AND public.has_project_access(user_id, c.project_id)
    )
  )
  OR (content_id IS NULL AND auth.uid() = user_id)
);

CREATE POLICY "Users can mark own notifications as read"
ON public.notifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications"
ON public.notifications FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;