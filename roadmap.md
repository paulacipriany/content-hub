# Security fixes

- [x] Enable leaked-password protection.
- [x] Scope only the selected database policies to project access.
- [x] Bind only the selected storage write policies to upload owners.
- [x] Validate selected policies with 30 database regression assertions, authenticated uploads and six navigation tests; update selected findings.

Validation boundary: cross-user runtime impersonation is unavailable in the managed database session. Policy conditions and scanner results passed, and authenticated storage operations passed. Appearance page rendering remained in loading state during browser verification; no unrelated changes were made.

# Dashboard shortcuts and branding

- [x] Add and verify a client-only content request shortcut on the project dashboard.
- [x] Show the client logo and name at the top of the project dashboard.
# Solicitação section

- [x] Add a "Solicitação" link under Workflow in the project sidebar, opening a dedicated page listing client requests.
- [x] Keep the request count visible on both Workflow and Solicitação.

# Home client requests

- [x] Add and verify client post request notifications on Home with direct access to each project's requests; three tests and the signed-in Home-to-requests flow passed.
