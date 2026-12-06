"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type ToastType = "success" | "error";

type ToastConfig = {
  type: ToastType;
  title: string;
  description?: string;
};

export function PageToast({ success }: { success?: string } = {}) {
  const searchParams = useSearchParams();
  const param = success ?? searchParams.get("success");
  const error = searchParams.get("error");

  const [toast, setToast] = useState<ToastConfig | null>(() => {
    if (param === "created") {
      return {
        type: "success",
        title: "Criado com sucesso",
        description: "O item foi salvo e está disponível na lista.",
      };
    }
    if (param === "updated") {
      return {
        type: "success",
        title: "Atualizado com sucesso",
        description: "As alterações foram salvas.",
      };
    }
    if (param === "deleted") {
      return {
        type: "success",
        title: "Excluído com sucesso",
        description: "O item foi removido.",
      };
    }
    if (error) {
      return {
        type: "error",
        title: "Erro",
        description: decodeURIComponent(error),
      };
    }
    return null;
  });

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 rounded-xl border p-4 shadow-lg ${
        toast.type === "success"
          ? "border-emerald-950/20 bg-emerald-50 text-emerald-900"
          : "border-red-950/20 bg-red-50 text-red-900"
      }`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-2 h-2 rounded-full ${
            toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        />
        <div>
          <p className="font-bold text-sm">{toast.title}</p>
          {toast.description && (
            <p className="text-xs mt-1">{toast.description}</p>
          )}
        </div>
        <button
          onClick={() => setToast(null)}
          className="ml-auto text-xs hover:underline"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}
