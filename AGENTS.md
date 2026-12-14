# Architecture rules

- Scope project data policies through the existing `public.has_project_access` helper so membership, ownership, and administrator/manager access stay consistent without recursive policies.
- Bind storage writes to the authenticated upload owner, retaining public-read rules separately so fixing write permissions does not change media visibility.
- Workflow card media is opt-in on the shared ContentCard and resolved by workflowPreviewImage; only production cards opt into a first-briefing-image fallback when final image media is absent, so other previews remain unchanged and videos still require covers.
- Derive global project badges and the selected Workflow total from the same per-project pending-status counts so both navigation views stay consistent.
- Keep auth-state callbacks synchronous and defer profile queries until after they return, so session locks cannot block dashboard loading.