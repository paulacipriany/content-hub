import { useState, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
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

interface UseConfirmDeleteReturn {
  confirmDelete: (onConfirm: () => void | Promise<void>, itemName?: string) => void;
  ConfirmDialog: React.FC;
}

export function useConfirmDelete(): UseConfirmDeleteReturn {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void | Promise<void>) | null>(null);
  const [itemName, setItemName] = useState('este item');

  const confirmDelete = useCallback((onConfirm: () => void | Promise<void>, name?: string) => {
    setPendingAction(() => onConfirm);
    setItemName(name ?? 'este item');
    setOpen(true);
  }, []);

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault(); // keep dialog open while the action runs
    if (!pendingAction) {
      setOpen(false);
      return;
    }
    setDeleting(true);
    try {
      await pendingAction();
      setOpen(false);
      setPendingAction(null);
    } catch (err: any) {
      toast.error('Erro ao excluir: ' + (err?.message || 'tente novamente'));
    } finally {
      setDeleting(false);
    }
  };

  const ConfirmDialog = () => (
    <AlertDialog open={open} onOpenChange={(v) => { if (!deleting) setOpen(v); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja excluir {itemName}? Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting && <Loader2 size={16} className="mr-2 animate-spin" />}
            {deleting ? 'Excluindo...' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirmDelete, ConfirmDialog };
}

