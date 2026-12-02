// Soft workflow status colors used by the calendar (card left borders + legend).
// Values are HSL triples defined as CSS variables in src/index.css (:root and .dark).

export type WorkflowColorKey =
  | 'idea'
  | 'production'
  | 'review'
  | 'approval-internal'
  | 'approval-client'
  | 'scheduled'
  | 'published';

export const WORKFLOW_CSS_VAR: Record<WorkflowColorKey, string> = {
  'idea': '--wf-idea',
  'production': '--wf-production',
  'review': '--wf-review',
  'approval-internal': '--wf-approval-internal',
  'approval-client': '--wf-approval-client',
  'scheduled': '--wf-scheduled',
  'published': '--wf-published',
};

// Compact legend shown above the calendar, in workflow order.
export const WORKFLOW_LEGEND: { key: WorkflowColorKey; label: string }[] = [
  { key: 'idea', label: 'Ideia' },
  { key: 'production', label: 'Produção' },
  { key: 'review', label: 'Revisão' },
  { key: 'approval-internal', label: 'Aprovação interna' },
  { key: 'approval-client', label: 'Aprovação do cliente' },
  { key: 'scheduled', label: 'Agendado' },
  { key: 'published', label: 'Publicado' },
];

// Every status stored in the database maps to one of the 7 legend colors.
export const STATUS_WORKFLOW_KEY: Record<string, WorkflowColorKey> = {
  'idea': 'idea',
  'idea-bank': 'idea',
  'client-request': 'idea',
  'production': 'production',
  'review': 'review',
  'approval-internal': 'approval-internal',
  'approval-client': 'approval-client',
  'scheduled': 'scheduled',
  'programmed': 'scheduled',
  'published': 'published',
};

export const workflowColorKey = (status?: string | null): WorkflowColorKey =>
  STATUS_WORKFLOW_KEY[status ?? ''] ?? 'idea';

// CSS color string for a content status, e.g. "hsl(var(--wf-review))".
export const workflowColor = (status?: string | null): string =>
  `hsl(var(${WORKFLOW_CSS_VAR[workflowColorKey(status)]}))`;
