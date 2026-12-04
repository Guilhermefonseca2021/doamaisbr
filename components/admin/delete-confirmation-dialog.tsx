"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type DeleteResult =
  | { success: true; message: string }
  | { error: string };

type DeleteConfirmationDialogProps = {
  item: { id: string; title: string } | null;
  itemType: "campanha" | "artigo";
  onClose: () => void;
  onDelete: (id: string) => Promise<DeleteResult>;
};

export function DeleteConfirmationDialog({
  item,
  itemType,
  onClose,
  onDelete,
}: DeleteConfirmationDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (item && dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [item]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  function closeDialog() {
    if (isDeleting) return;
    setError(null);
    onClose();
  }

  async function confirmDelete() {
    if (!item || isDeleting) return;
    setIsDeleting(true);
    setError(null);

    try {
      const result = await onDelete(item.id);
      if ("error" in result) {
        setError(result.error);
        router.refresh();
        return;
      }

      setToast(result.message);
      onClose();
      router.refresh();
    } catch {
      setError(`Não foi possível excluir o ${itemType}. Tente novamente.`);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      {item && (
        <dialog
          ref={dialogRef}
          aria-labelledby="delete-dialog-title"
          aria-describedby="delete-dialog-description"
          onCancel={(event) => {
            event.preventDefault();
            closeDialog();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-emerald-950/10 bg-white p-0 text-[#18332c] shadow-2xl backdrop:bg-black/60"
        >
          <div className="p-6 sm:p-8">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-red-50 text-xl font-bold text-red-700" aria-hidden="true">
              !
            </div>
            <h2 id="delete-dialog-title" className="mt-5 text-xl font-bold">
              Confirmar exclusão
            </h2>
            <p id="delete-dialog-description" className="mt-3 break-words leading-6 text-[#60716b]">
              Tem certeza de que deseja excluir {itemType}{" "}
              <strong className="text-[#18332c]">“{item.title}”</strong>? Esta ação não pode ser desfeita.
            </p>

            {itemType === "campanha" && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-5 text-amber-900">
                Doações pagas da campanha permanecem no histórico. Apenas doações pendentes serão removidas junto com a campanha.
              </p>
            )}

            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                autoFocus
                disabled={isDeleting}
                onClick={closeDialog}
                className="min-h-11 rounded-full border border-emerald-950/15 px-5 py-2 font-semibold text-[#60716b] hover:bg-[#f7f8f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="min-h-11 rounded-full bg-red-700 px-5 py-2 font-bold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                {isDeleting ? "Excluindo..." : "Sim, excluir"}
              </button>
            </div>
          </div>
        </dialog>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[100] max-w-[calc(100vw-2.5rem)] rounded-xl bg-emerald-800 px-5 py-4 font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}
