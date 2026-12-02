ALTER POLICY "Authenticated users can view projects" ON public.projects TO authenticated USING (public.has_project_access(auth.uid(), id));
ALTER POLICY "Authenticated users can view contents" ON public.contents TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can view media library" ON public.media_library TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can view platform profiles" ON public.project_platform_profiles TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can view project members" ON public.project_members TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can view content approvers" ON public.content_approvers TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = content_approvers.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Authenticated users can view post analyses" ON public.post_analyses TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = post_analyses.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Authenticated users can view comments" ON public.comments TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = comments.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Authenticated users can view checklist items" ON public.checklist_items TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = checklist_items.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Authenticated users can view status history" ON public.status_history TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = status_history.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Authenticated users can view approvals" ON public.approvals TO authenticated USING (EXISTS (SELECT 1 FROM public.contents c WHERE c.id = approvals.content_id AND public.has_project_access(auth.uid(), c.project_id)));
ALTER POLICY "Profiles viewable by authenticated" ON public.profiles TO authenticated USING (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.has_role(auth.uid(), 'moderator'::public.app_role)
  OR EXISTS (
    SELECT 1 FROM public.projects p
    WHERE public.has_project_access(auth.uid(), p.id)
      AND (p.owner_id = profiles.user_id OR EXISTS (
        SELECT 1 FROM public.project_members pm
        WHERE pm.project_id = p.id AND pm.user_id = profiles.user_id
      ))
  )
);
ALTER POLICY "Authenticated users can view project notes" ON public.project_notes TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can update project notes" ON public.project_notes TO authenticated USING (public.has_project_access(auth.uid(), project_id)) WITH CHECK (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can delete project notes" ON public.project_notes TO authenticated USING (public.has_project_access(auth.uid(), project_id));
ALTER POLICY "Authenticated users can view note items" ON public.project_note_items TO authenticated USING (EXISTS (SELECT 1 FROM public.project_notes n WHERE n.id = project_note_items.note_id AND public.has_project_access(auth.uid(), n.project_id)));
ALTER POLICY "Authenticated users can create note items" ON public.project_note_items TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.project_notes n WHERE n.id = project_note_items.note_id AND public.has_project_access(auth.uid(), n.project_id)));
ALTER POLICY "Authenticated users can update note items" ON public.project_note_items TO authenticated USING (EXISTS (SELECT 1 FROM public.project_notes n WHERE n.id = project_note_items.note_id AND public.has_project_access(auth.uid(), n.project_id))) WITH CHECK (EXISTS (SELECT 1 FROM public.project_notes n WHERE n.id = project_note_items.note_id AND public.has_project_access(auth.uid(), n.project_id)));
ALTER POLICY "Authenticated users can delete note items" ON public.project_note_items TO authenticated USING (EXISTS (SELECT 1 FROM public.project_notes n WHERE n.id = project_note_items.note_id AND public.has_project_access(auth.uid(), n.project_id)));
ALTER POLICY "Authenticated users can upload note images" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'note-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can update note images" ON storage.objects TO authenticated USING (bucket_id = 'note-images' AND owner_id = (SELECT auth.uid()::text)) WITH CHECK (bucket_id = 'note-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can delete note images" ON storage.objects TO authenticated USING (bucket_id = 'note-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can upload client logos" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'client-logos' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can update client logos" ON storage.objects TO authenticated USING (bucket_id = 'client-logos' AND owner_id = (SELECT auth.uid()::text)) WITH CHECK (bucket_id = 'client-logos' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can delete client logos" ON storage.objects TO authenticated USING (bucket_id = 'client-logos' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can upload media" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'content-media' AND owner_id = (SELECT auth.uid()::text));