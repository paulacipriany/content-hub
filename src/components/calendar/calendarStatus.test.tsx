import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { readFileSync } from 'fs';
import StatusLegend from './StatusLegend';
import WeeklyContentCard from './WeeklyContentCard';
import { workflowColor, workflowColorKey, WORKFLOW_LEGEND, WORKFLOW_CSS_VAR } from '@/data/workflowColors';

const fakeContent = (status: string) => ({
  id: 'c1',
  title: 'Post de teste',
  status,
  platform: ['instagram'],
  content_type: 'post',
  project: { name: 'Cliente' },
  media_urls: [],
  copy_text: '',
} as any);

describe('StatusLegend', () => {
  it('shows the 7 workflow statuses in workflow order', () => {
    expect(WORKFLOW_LEGEND.map(l => l.label)).toEqual([
      'Ideia',
      'Produção',
      'Revisão',
      'Aprovação interna',
      'Aprovação do cliente',
      'Agendado',
      'Publicado',
    ]);
  });

  it('renders one color swatch per status', () => {
    const { container } = render(<StatusLegend />);
    expect(screen.getByText('Status')).toBeInTheDocument();
    const swatches = [...container.querySelectorAll<HTMLElement>('[data-status]')];
    expect(swatches.map(s => s.dataset.status)).toEqual(WORKFLOW_LEGEND.map(l => l.key));
  });
});

describe('workflowColor', () => {
  it('gives every workflow status its own soft color', () => {
    expect(workflowColor('idea')).toBe('hsl(var(--wf-idea))');
    expect(workflowColor('production')).toBe('hsl(var(--wf-production))');
    expect(workflowColor('review')).toBe('hsl(var(--wf-review))');
    expect(workflowColor('approval-internal')).toBe('hsl(var(--wf-approval-internal))');
    expect(workflowColor('approval-client')).toBe('hsl(var(--wf-approval-client))');
    expect(workflowColor('scheduled')).toBe('hsl(var(--wf-scheduled))');
    expect(workflowColor('published')).toBe('hsl(var(--wf-published))');
  });

  it('folds the extra statuses into the legend colors', () => {
    expect(workflowColorKey('idea-bank')).toBe('idea');
    expect(workflowColorKey('client-request')).toBe('idea');
    expect(workflowColorKey('programmed')).toBe('scheduled');
    expect(workflowColorKey('')).toBe('idea');
    expect(workflowColorKey(null)).toBe('idea');
  });

  it('defines the colors as soft CSS variables in both themes', () => {
    const css = readFileSync('src/index.css', 'utf8');
    Object.values(WORKFLOW_CSS_VAR).forEach(variable => {
      const definition = new RegExp(`\\${variable}:`, 'g');
      expect(css.match(definition)).toHaveLength(2);
    });
  });
});

describe('WeeklyContentCard', () => {
  it('paints the left band with the color of the content status', () => {
    const { container } = render(
      <DndContext>
        <WeeklyContentCard content={fakeContent('approval-client')} onClick={() => {}} />
      </DndContext>
    );
    const band = container.querySelector<HTMLElement>('.status-bar');
    expect(band).not.toBeNull();
    expect(band!.dataset.status).toBe('approval-client');
  });

  it('uses the idea color for a draft content', () => {
    const { container } = render(
      <DndContext>
        <WeeklyContentCard content={fakeContent('idea')} onClick={() => {}} />
      </DndContext>
    );
    const band = container.querySelector<HTMLElement>('.status-bar');
    expect(band!.dataset.status).toBe('idea');
  });
});
