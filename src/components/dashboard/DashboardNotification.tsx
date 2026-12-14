import { ArrowRight, LucideIcon } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

export interface DashboardNotificationProject {
  projectId: string;
  projectName: string;
  count: number;
}

interface DashboardNotificationProps {
  icon: LucideIcon;
  label: string;
  projects: DashboardNotificationProject[];
  pathFor: (projectId: string) => string;
  onNavigate: (path: string) => void;
  className?: string;
  itemLabel?: { singular: string; plural: string };
  showSingleProjectName?: boolean;
}

const DashboardNotification = ({
  icon: Icon,
  label,
  projects,
  pathFor,
  onNavigate,
  className,
  itemLabel = { singular: 'item', plural: 'itens' },
  showSingleProjectName = false,
}: DashboardNotificationProps) => {
  if (projects.length === 0) return null;

  const summary = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        <Icon size={18} className="shrink-0" />
        <span className="text-sm font-medium">
          {label}
          {showSingleProjectName && projects.length === 1 && (
            <span className="mt-0.5 block text-xs font-normal">{projects[0].projectName}</span>
          )}
        </span>
      </span>
    </>
  );

  if (projects.length === 1) {
    return (
      <button
        type="button"
        onClick={() => onNavigate(pathFor(projects[0].projectId))}
        className={cn(
          'flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all hover:shadow-sm hover:brightness-105 active:scale-[0.99]',
          className,
        )}
      >
        {summary}
        <ArrowRight size={16} className="shrink-0" />
      </button>
    );
  }

  return (
    <Accordion type="single" collapsible className={cn('w-full rounded-xl border', className)}>
      <AccordionItem value="projects" className="border-0">
        <AccordionTrigger className="w-full gap-3 px-4 py-3 text-left hover:no-underline hover:brightness-105">
          {summary}
        </AccordionTrigger>
        <AccordionContent className="px-3 pb-3 pt-0">
          <div className="space-y-1.5 border-t border-current/10 pt-3">
            {projects.map(project => (
              <button
                type="button"
                key={project.projectId}
                onClick={() => onNavigate(pathFor(project.projectId))}
                className="flex w-full items-center justify-between gap-3 rounded-lg bg-background/40 px-3 py-2.5 text-left transition-colors hover:bg-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{project.projectName}</span>
                  <span className="mt-0.5 block text-xs opacity-80">
                    {project.count} {project.count === 1 ? itemLabel.singular : itemLabel.plural}
                  </span>
                </span>
                <ArrowRight size={15} className="shrink-0" />
              </button>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export default DashboardNotification;
