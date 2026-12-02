import { WORKFLOW_LEGEND, WORKFLOW_CSS_VAR } from '@/data/workflowColors';
import { cn } from '@/lib/utils';

interface Props {
  className?: string;
}

// Compact color legend for the workflow statuses shown in the calendar.
const StatusLegend = ({ className }: Props) => (
  <div
    className={cn(
      "flex items-center gap-x-4 gap-y-1 flex-wrap px-4 py-1.5 border-t border-border/40 bg-muted/20",
      className
    )}
  >
    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
      Status
    </span>
    {WORKFLOW_LEGEND.map(({ key, label }) => (
      <span key={key} className="flex items-center gap-1.5">
        <span
          data-status={key}
          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
          style={{ backgroundColor: `hsl(var(${WORKFLOW_CSS_VAR[key]}))` }}
        />
        <span className="text-[11px] leading-none text-foreground/80">{label}</span>
      </span>
    ))}
  </div>
);

export default StatusLegend;
