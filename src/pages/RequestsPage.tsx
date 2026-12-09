import TopBar from '@/components/layout/TopBar';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { CONTENT_TYPE_LABELS, ContentType } from '@/data/types';
import { platformIcon } from '@/components/content/PlatformIcons';
import { stripHtml } from '@/components/content/previews/previewUtils';
import { Inbox, ArrowRight, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useClientFromUrl } from '@/hooks/useClientFromUrl';

const RequestsPage = () => {
  useClientFromUrl();
  const { projectContents, setSelectedContent, updateContentStatus } = useApp();
  const { role } = useAuth();
  const isClient = role === 'client';
  const requests = projectContents.filter(c => c.status === 'client-request');

  const briefingImages = (c: any): string[] =>
    Array.isArray(c.briefing_images) ? c.briefing_images.filter((u: string) => !!u) : [];

  const requestDate = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      : 'Sem data';

  return (
    <>
      <TopBar title="Solicitação" subtitle="Conteúdos solicitados pelo cliente" />
      <div className="p-6">
        {requests.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-primary/10">
              <Inbox size={32} className="text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-1">Nenhuma solicitação</h2>
            <p className="text-sm text-muted-foreground">
              {isClient
                ? 'Use o botão “Solicitar conteúdo” no dashboard para enviar um novo pedido.'
                : 'O cliente ainda não enviou solicitações de conteúdo.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map(c => {
              const images = briefingImages(c);
              const briefing = stripHtml(c.description || '');
              return (
                <div
                  key={c.id}
                  className="border rounded-xl p-4 flex items-start gap-4 hover:shadow-sm transition-shadow"
                  style={{ backgroundColor: '#eaf2fc', borderColor: '#000000', borderWidth: '2px' }}
                >
                  {images.length > 0 ? (
                    <img
                      src={images[0]}
                      alt=""
                      className="w-24 h-24 rounded-lg object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Inbox size={24} className="text-primary" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span
                        className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium uppercase"
                        style={{ backgroundColor: '#ff88db', color: '#000000', borderRadius: '5px' }}
                      >
                        {CONTENT_TYPE_LABELS[c.content_type as ContentType] ?? c.content_type ?? 'Conteúdo'}
                      </span>
                      {platformIcon(c.platform, 14, true)}
                    </div>
                    <span className="text-sm font-medium text-foreground block mb-1">{c.title}</span>
                    {briefing ? (
                      <p className="text-xs text-muted-foreground line-clamp-3">{briefing}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Sem briefing</p>
                    )}
                    {images.length > 1 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        +{images.length - 1} {images.length - 1 === 1 ? 'imagem de referência' : 'imagens de referência'}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Solicitado em {requestDate(c.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-col items-stretch gap-2 flex-shrink-0 w-[190px]">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1 text-xs font-semibold w-full justify-center"
                      onClick={() => setSelectedContent(c)}
                    >
                      <Eye size={14} /> Ver briefing
                    </Button>
                    {!isClient && (
                      <Button
                        size="sm"
                        className="btn-action-primary gap-1 text-xs font-semibold w-full justify-center border-0"
                        onClick={() => updateContentStatus(c.id, 'idea')}
                      >
                        <ArrowRight size={14} /> Aceitar e criar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

export default RequestsPage;
