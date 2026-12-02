"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { Article } from "@/types/domain";
import { deleteArticleFormAction, toggleArticleStatusFormAction } from "@/lib/actions/articles";

type ArticlesTableProps = {
  articles: Article[];
};

export default function ArticlesTable({ articles }: ArticlesTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const id = formData.get("id") as string;
    if (!window.confirm(`Tem certeza que deseja excluir o artigo "${id}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    setDeletingId(id);
  }

  return (
    <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-emerald-950/10 bg-[#eef1ec]">
            <th className="px-6 py-3 font-semibold text-[#60716b]">Título</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Slug</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Categoria</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Status</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-emerald-950/10">
          {articles.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-6 py-8 text-center text-[#60716b]">
                Nenhum artigo cadastrado.
              </td>
            </tr>
          ) : (
            articles.map((article) => (
              <tr key={article.id} className="hover:bg-[#f7f8f5]/50 transition">
                <td className="px-6 py-4 font-medium">{article.title}</td>
                <td className="px-6 py-4 text-[#60716b]">{article.slug}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 rounded bg-[#e8ede7] text-[#4d645d] text-xs">{article.category}</span>
                </td>
                <td className="px-6 py-4">
                  <form action={toggleArticleStatusFormAction}>
                    <input type="hidden" name="id" value={article.id} />
                    <input type="hidden" name="status" value={article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"} />
                    <button
                      type="submit"
                      className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                        article.status === "PUBLISHED"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {article.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                    </button>
                  </form>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Link href={`/admin/artigos/${article.id}`} className="px-3 py-2 rounded-lg bg-[#18332c] text-xs font-bold text-white hover:bg-[#25483f]">
                      Editar
                    </Link>
                    <form action={deleteArticleFormAction} onSubmit={handleDelete} className="inline">
                      <input type="hidden" name="id" value={article.id} />
                      <button
                        type="submit"
                        disabled={deletingId === article.id}
                        className={`px-3 py-2 rounded-lg bg-red-100 text-xs font-bold text-red-700 hover:bg-red-200 transition ${
                          deletingId === article.id ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        {deletingId === article.id ? "Excluindo..." : "Excluir"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
