ALTER POLICY "Authenticated users can view commemorative dates"
ON public.commemorative_dates
TO authenticated
USING (public.has_project_access(auth.uid(), project_id));