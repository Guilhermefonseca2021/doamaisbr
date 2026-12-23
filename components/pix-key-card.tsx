"use client";

import { useState } from "react";

export function PixKeyCard({ pixKey }: { pixKey: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-6 rounded-3xl border border-emerald-950/10 bg-[#f4f8f2] p-5">
      <p className="text-sm font-bold text-[#18332c]">Doe direto pela chave Pix</p>
      <p className="mt-1 text-sm leading-6 text-[#60716b]">
        Copie a chave, abra o aplicativo do seu banco e faça a doação no valor que quiser.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 truncate rounded-2xl border border-emerald-950/10 bg-white px-4 py-3 text-sm font-semibold text-[#18332c]">
          {pixKey}
        </code>
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-full bg-[#18332c] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#234a40]"
        >
          {copied ? "Chave copiada!" : "Copiar chave Pix"}
        </button>
      </div>
    </div>
  );
}
