# Architecture rules

- Scope project data policies through the existing `public.has_project_access` helper so membership, ownership, and administrator/manager access stay consistent without recursive policies.
- Bind storage writes to the authenticated upload owner, retaining public-read rules separately so fixing write permissions does not change media visibility.