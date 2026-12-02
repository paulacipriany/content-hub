import TopBar from '@/components/layout/TopBar';
import { useApp } from '@/contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Pencil, Trash2, X, Check, ImagePlus, Loader2, Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { STATUS_LABELS, STATUS_COLORS, WorkflowStatus, Platform, PLATFORM_LABELS } from '@/data/types';
import { cn } from '@/lib/utils';
import { useState, useRef, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { PlatformSelector, platformIcon } from '@/components/content/PlatformIcons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const COLORS = ['#F97316', '#8B5CF6', '#10B981', '#3B82F6', '#EF4444', '#EC4899', '#14B8A6', '#F59E0B'];

const uploadLogo = (
  projectId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string | null> => {
  return new Promise(async (resolve) => {
    try {
      const ext = file.name.split('.').pop();
      // A new object lets authorized editors replace the logo without
      // overwriting an upload owned by another user.
      const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
      const { data: { session } } = await supabase.auth.getSession();

      if (onProgress) onProgress(5);

      if (supabaseUrl && supabaseKey) {
        const xhr = new XMLHttpRequest();
        const url = `${supabaseUrl}/storage/v1/object/client-logos/${path}`;
        xhr.open('POST', url);
        xhr.setRequestHeader('apikey', supabaseKey);
        if (session?.access_token) {
          xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`);
        }
        xhr.setRequestHeader('x-upsert', 'true');

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            if (onProgress) onProgress(Math.min(percent, 99));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            if (onProgress) onProgress(100);
            const { data: { publicUrl } } = supabase.storage.from('client-logos').getPublicUrl(path);
            resolve(publicUrl);
          } else {
            uploadWithSdk();
          }
        };

        xhr.onerror = () => {
          uploadWithSdk();
        };

        xhr.send(file);
      } else {
        uploadWithSdk();
      }

      async function uploadWithSdk() {
        let progress = 15;
        if (onProgress) onProgress(progress);
        const timer = setInterval(() => {
          progress = Math.min(progress + 15, 90);
          if (onProgress) onProgress(progress);
        }, 80);
        const { error } = await supabase.storage.from('client-logos').upload(path, file, { upsert: true });
        clearInterval(timer);
        if (error) {
          if (onProgress) onProgress(0);
          resolve(null);
          return;
        }
        if (onProgress) onProgress(100);
        const { data: { publicUrl } } = supabase.storage.from('client-logos').getPublicUrl(path);
        resolve(publicUrl);
      }
    } catch (e) {
      if (onProgress) onProgress(0);
      resolve(null);
    }
  });
};

const LogoUploadButton = ({
  logoUrl,
  onUpload,
  uploading,
  progress = 0
}: {
  logoUrl?: string | null;
  onUpload: (file: File) => void;
  uploading: boolean;
  progress?: number;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={uploading}
        onClick={() => ref.current?.click()}
        className="w-14 h-14 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center overflow-hidden hover:border-primary/40 transition-colors flex-shrink-0 relative disabled:opacity-90"
      >
        {uploading ? (
          <div className="flex flex-col items-center justify-center gap-0.5">
            <Loader2 size={16} className="animate-spin text-primary" />
            <span className="text-[10px] font-bold text-primary">{progress}%</span>
          </div>
        ) : logoUrl ? (
          <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
        ) : (
          <ImagePlus size={18} className="text-muted-foreground" />
        )}
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ''; }} />
      <div className="flex flex-col justify-center">
        <span className="text-xs text-muted-foreground font-medium">
          {uploading ? `Enviando logo (${progress}%)...` : logoUrl ? 'Clique para trocar' : 'Adicionar logo'}
        </span>
        {uploading && (
          <div className="w-24 h-1 bg-secondary rounded-full mt-1.5 overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-150 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const ProjectsPage = () => {
  const { contents, projects, refetch, setSelectedProject } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newLogoUrl, setNewLogoUrl] = useState<string | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [progressNew, setProgressNew] = useState(0);
  const [newPlatforms, setNewPlatforms] = useState<Platform[]>([]);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [uploadingEdit, setUploadingEdit] = useState(false);
  const [progressEdit, setProgressEdit] = useState(0);
  const [editPlatforms, setEditPlatforms] = useState<Platform[]>([]);

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterPlatforms, setFilterPlatforms] = useState<Platform[]>([]);

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    return projects.filter(p => {
      if (term && !p.name.toLowerCase().includes(term)) return false;
      if (filterPlatforms.length > 0) {
        const pl = ((p as any).platforms ?? []) as Platform[];
        if (!filterPlatforms.some(fp => pl.includes(fp))) return false;
      }
      return true;
    });
  }, [projects, search, filterPlatforms]);

  const activeFiltersCount = (search ? 1 : 0) + (filterPlatforms.length > 0 ? 1 : 0);

  const handleNewLogoUpload = async (file: File) => {
    setUploadingNew(true);
    setProgressNew(0);
    const tempId = crypto.randomUUID();
    const url = await uploadLogo(tempId, file, (p) => setProgressNew(p));
    if (url) setNewLogoUrl(url);
    setUploadingNew(false);
    setProgressNew(0);
  };

  const handleCreate = async () => {
    if (!newName.trim() || !user || creating) return;
    setCreating(true);
    try {
      const { error } = await supabase.from('projects').insert({
        name: newName.trim(),
        color: newColor,
        owner_id: user.id,
        logo_url: newLogoUrl,
        platforms: newPlatforms.length > 0 ? newPlatforms : ['instagram'],
      } as any);
      if (error) {
        toast({ title: 'Erro ao criar cliente', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Projeto criado com sucesso' });
        setNewName('');
        setNewLogoUrl(null);
        setNewPlatforms([]);
        setShowCreate(false);
        await refetch();
      }
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (project: any) => {
    setEditingId(project.id);
    setEditName(project.name);
    setEditColor(project.color);
    setEditLogoUrl(project.logo_url ?? null);
    setEditPlatforms(project.platforms ?? []);
  };

  const handleEditLogoUpload = async (file: File) => {
    if (!editingId) return;
    setUploadingEdit(true);
    setProgressEdit(0);
    const url = await uploadLogo(editingId, file, (p) => setProgressEdit(p));
    if (url) setEditLogoUrl(url);
    setUploadingEdit(false);
    setProgressEdit(0);
  };

  const handleUpdate = async () => {
    if (!editingId || !editName.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const { error } = await supabase.from('projects').update({
        name: editName.trim(),
        color: editColor,
        logo_url: editLogoUrl,
        platforms: editPlatforms.length > 0 ? editPlatforms : ['instagram'],
      } as any).eq('id', editingId);
      if (error) {
        toast({ title: 'Erro ao atualizar', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Projeto atualizado com sucesso' });
        setEditingId(null);
        await refetch();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('projects').delete().eq('id', deleteId);
    if (error) {
      toast({ title: 'Erro ao excluir', description: error.message, variant: 'destructive' });
    } else {
      setDeleteId(null);
      await refetch();
    }
  };

  return (
    <>
      <TopBar
        title="Projetos"
        subtitle="Gerencie seus projetos e campanhas"
        actions={
          <Button size="sm" className="gap-1.5 h-9 btn-action-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> <span className="hidden sm:inline">Novo projeto</span>
          </Button>
        }
      />
      <div className="p-6">

        {showCreate && (
          <div className="bg-card border border-border rounded-xl p-5 mb-4 space-y-3">
            <LogoUploadButton logoUrl={newLogoUrl} onUpload={handleNewLogoUpload} uploading={uploadingNew} progress={progressNew} />
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Nome do projeto..."
              className="w-full h-9 px-3 rounded-md bg-secondary text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
              autoFocus
            />
            <div className="flex items-center gap-2 flex-wrap">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setNewColor(c)}
                  className="w-6 h-6 rounded-full border-2 transition-all"
                  style={{ backgroundColor: c, borderColor: newColor === c ? 'var(--foreground)' : 'transparent' }}
                />
              ))}
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="color"
                  value={newColor.length === 7 ? newColor : '#000000'}
                  onChange={e => setNewColor(e.target.value.toUpperCase())}
                  className="w-7 h-7 rounded border border-border cursor-pointer bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded"
                />
                <input
                  value={newColor}
                  onChange={e => {
                    const v = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(v) || v === '#') setNewColor(v);
                  }}
                  maxLength={7}
                  placeholder="#000000"
                  className="w-20 h-7 px-2 rounded-md bg-secondary text-xs text-foreground font-mono placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">Redes sociais</span>
              <PlatformSelector selected={newPlatforms} onChange={setNewPlatforms} size={36} />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleCreate} disabled={creating} className="gap-1.5">
                {creating ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Criando...</span>
                  </>
                ) : (
                  'Criar'
                )}
              </Button>
              <Button size="sm" variant="outline" onClick={() => { setShowCreate(false); setNewLogoUrl(null); }} disabled={creating}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {/* Filters bar */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar projeto..."
              className="w-full h-9 pl-9 pr-8 rounded-md bg-secondary text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                title="Limpar"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 h-9">
                <Filter size={14} />
                Redes sociais
                {filterPlatforms.length > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold">
                    {filterPlatforms.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56 p-2">
              <div className="text-xs font-medium text-muted-foreground px-2 py-1.5">Filtrar por rede</div>
              <div className="space-y-0.5">
                {(Object.keys(PLATFORM_LABELS) as Platform[]).map(pl => {
                  const checked = filterPlatforms.includes(pl);
                  return (
                    <button
                      key={pl}
                      onClick={() => setFilterPlatforms(prev => checked ? prev.filter(p => p !== pl) : [...prev, pl])}
                      className={cn(
                        "flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm text-left transition-colors",
                        checked ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                      )}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded border flex items-center justify-center flex-shrink-0",
                        checked ? "bg-primary border-primary" : "border-border"
                      )}>
                        {checked && <Check size={12} className="text-primary-foreground" />}
                      </div>
                      <span className="flex-1">{PLATFORM_LABELS[pl]}</span>
                    </button>
                  );
                })}
              </div>
              {filterPlatforms.length > 0 && (
                <button
                  onClick={() => setFilterPlatforms([])}
                  className="w-full mt-2 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  Limpar seleção
                </button>
              )}
            </PopoverContent>
          </Popover>

          {activeFiltersCount > 0 && (
            <button
              onClick={() => { setSearch(''); setFilterPlatforms([]); }}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Limpar filtros
            </button>
          )}

          <div className="ml-auto text-xs text-muted-foreground">
            {filteredProjects.length} de {projects.length}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map(project => {
            const projectContents = contents.filter(c => c.project_id === project.id);
            const isEditing = editingId === project.id;

            return (
              <div
                key={project.id}
                className="bg-card border border-border rounded-xl p-5 text-left hover:shadow-md hover:border-primary/20 transition-all group relative"
              >
                {/* Action buttons */}
                <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button
                    onClick={(e) => { e.stopPropagation(); startEdit(project); }}
                    className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                    title="Editar"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteId(project.id); }}
                    className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Excluir"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-3" onClick={e => e.stopPropagation()}>
                    <LogoUploadButton logoUrl={editLogoUrl} onUpload={handleEditLogoUpload} uploading={uploadingEdit} progress={progressEdit} />
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      className="w-full h-9 px-3 rounded-md bg-secondary text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                      autoFocus
                    />
                    <div className="flex items-center gap-2 flex-wrap">
                      {COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => setEditColor(c)}
                          className="w-5 h-5 rounded-full border-2 transition-all"
                          style={{ backgroundColor: c, borderColor: editColor === c ? 'var(--foreground)' : 'transparent' }}
                        />
                      ))}
                      <div className="flex items-center gap-1.5 ml-1">
                        <input
                          type="color"
                          value={editColor.length === 7 ? editColor : '#000000'}
                          onChange={e => setEditColor(e.target.value.toUpperCase())}
                          className="w-7 h-7 rounded border border-border cursor-pointer bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded"
                        />
                        <input
                          value={editColor}
                          onChange={e => {
                            const v = e.target.value;
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(v) || v === '#') setEditColor(v);
                          }}
                          maxLength={7}
                          placeholder="#000000"
                          className="w-20 h-7 px-2 rounded-md bg-secondary text-xs text-foreground font-mono placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-muted-foreground">Redes sociais</span>
                      <PlatformSelector selected={editPlatforms} onChange={setEditPlatforms} size={32} />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="gap-1.5" onClick={handleUpdate} disabled={savingEdit}>
                        {savingEdit ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Salvando...</span>
                          </>
                        ) : (
                          <>
                            <Check size={14} />
                            <span>Salvar</span>
                          </>
                        )}
                      </Button>
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setEditingId(null)} disabled={savingEdit}>
                        <X size={14} /> Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => { setSelectedProject(project); navigate(`/clients/${project.id}/dashboard`); }}
                    className="w-full text-left"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0" style={{ backgroundColor: project.color + '20' }}>
                        {(project as any).logo_url ? (
                          <img src={(project as any).logo_url} alt={project.name} className="w-full h-full object-cover" />
                        ) : (
                          <FolderOpen size={20} style={{ color: project.color }} />
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{project.name}</h3>
                        <p className="text-xs text-muted-foreground">{projectContents.length} conteúdos</p>
                      </div>
                    </div>

                    {/* Platform icons */}
                    {(project as any).platforms && (project as any).platforms.length > 0 && (
                      <div className="mb-3">
                        <div className="text-xs text-muted-foreground mb-1.5">Redes sociais</div>
                        {platformIcon((project as any).platforms as Platform[], 20, true)}
                      </div>
                    )}

                  </button>
                )}
              </div>
            );
          })}
          {projects.length === 0 && (
            <div className="col-span-full text-center py-20 text-muted-foreground">
              <FolderOpen size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-sm">Nenhum projeto ainda.</p>
              <p className="text-xs mt-1">Crie seu primeiro projeto para organizar seus conteúdos!</p>
            </div>
          )}
          {projects.length > 0 && filteredProjects.length === 0 && (
            <div className="col-span-full text-center py-20 text-muted-foreground">
              <Search size={40} className="mx-auto mb-4 opacity-50" />
              <p className="text-sm">Nenhum projeto encontrado.</p>
              <p className="text-xs mt-1">Tente ajustar a busca ou os filtros.</p>
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir projeto?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação não pode ser desfeita. Todos os conteúdos vinculados a este projeto também serão afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ProjectsPage;
