"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createCampaign, updateCampaign, type CampaignFormInput } from "@/lib/actions/campaigns";
import { uploadCampaignImage } from "@/lib/actions/upload";

type CampaignFormProps = {
  campaignId?: string;
  initialData?: Partial<CampaignFormInput>;
};

export function CampaignForm({ campaignId, initialData }: CampaignFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setServerError(null);
    setSuccess(null);

    let finalCoverImage = (formData.get("coverImage") as string) || undefined;

    const file = formData.get("image") as File | null;
    if (file && file.size > 0) {
      const uploadResult = await uploadCampaignImage(formData);
      if (!uploadResult.success) {
        setServerError(uploadResult.error);
        return;
      }
      finalCoverImage = uploadResult.url;
    }

    const input: CampaignFormInput = {
      title: formData.get("title") as string,
      slug: formData.get("slug") as string,
      description: formData.get("description") as string,
      content: (formData.get("content") as string) || "",
      coverImage: finalCoverImage ?? (initialData?.coverImage ?? undefined),
      pixKey: (formData.get("pixKey") as string)?.trim() || null,
      goalAmount: Number(formData.get("goalAmount")),
      status: (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT",
      featured: formData.get("featured") === "on",
      publishedAt: (formData.get("publishedAt") as string) || undefined,
    };

    startTransition(async () => {
      if (campaignId) {
        const result = await updateCampaign(campaignId, input);
        if ("error" in result && result.error && "formErrors" in result.error) {
          setServerError(result.error.formErrors.join(" "));
        } else {
          setSuccess(input.status === "PUBLISHED" ? "Campanha publicada com sucesso!" : "Campanha salva como rascunho.");
        }
      } else {
        const result = await createCampaign(input);
        if ("error" in result && result.error && "formErrors" in result.error) {
          setServerError(result.error.formErrors.join(" "));
        } else {
          setSuccess(input.status === "PUBLISHED" ? "Campanha publicada com sucesso!" : "Campanha salva como rascunho.");
        }
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      {campaignId && <input type="hidden" name="id" value={campaignId} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="title">
            Título
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            defaultValue={initialData?.title ?? ""}
            className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="slug">
            Slug
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            required
            defaultValue={initialData?.slug ?? ""}
            className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="description">
          Descrição resumida
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          required
          defaultValue={initialData?.description ?? ""}
          className="h-32 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="content">
          Conteúdo completo
        </label>
        <textarea
          id="content"
          name="content"
          rows={10}
          defaultValue={initialData?.content ?? ""}
          className="h-64 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="coverImage">
          Imagem de capa (URL da imagem)
        </label>
        <input
          id="coverImage"
          name="coverImage"
          type="url"
          placeholder="https://exemplo.com/imagem.jpg"
          defaultValue={initialData?.coverImage ?? ""}
          className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
        />
        <p className="mt-1 text-xs text-[#60716b]">Opcional. Cole o link direto da imagem hospedada.</p>
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="image">
          Ou enviar arquivo da campanha
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              setImagePreview(URL.createObjectURL(file));
            }
          }}
          className="mt-2 w-full rounded-xl border border-emerald-950/15 px-4 py-2 focus:ring-2 focus:ring-emerald-500"
        />
        {imagePreview && (
          <div className="mt-3">
            <img src={imagePreview} alt="Preview" className="max-h-48 rounded-xl border border-emerald-950/15 object-cover" />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-bold mb-1" htmlFor="pixKey">
          Chave Pix fixa desta campanha
        </label>
        <input
          id="pixKey"
          name="pixKey"
          type="text"
          placeholder="E-mail, telefone, CPF/CNPJ ou chave aleatória"
          defaultValue={initialData?.pixKey ?? ""}
          className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
        />
        <p className="mt-1 text-xs text-[#60716b]">Opcional. Aparece num card abaixo do título desta campanha para o doador copiar e doar pelo banco. Cada campanha pode ter a sua.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="goalAmount">
            Meta financeira (R$)
          </label>
          <input
            id="goalAmount"
            name="goalAmount"
            type="number"
            required
            min="0"
            defaultValue={initialData?.goalAmount?.toString() ?? ""}
            className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={initialData?.status ?? "DRAFT"}
            className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
          >
            <option value="DRAFT">Rascunho</option>
            <option value="PUBLISHED">Publicado</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          id="featured"
          name="featured"
          type="checkbox"
          className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
          defaultChecked={initialData?.featured === true}
        />
        <label htmlFor="featured" className="text-sm font-bold">
          Campanha em destaque
        </label>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="publishedAt" className="text-sm font-bold">
          Período de publicação
        </label>
        <input id="publishedAt" name="publishedAt" type="datetime-local" defaultValue={initialData?.publishedAt ?? ""} className="h-10 rounded-xl border border-emerald-950/15 px-3" />
      </div>

      {success && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800" role="status">{success}</p>
      )}
      {serverError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 rounded-full bg-[#18332c] px-6 py-3 font-bold text-white disabled:opacity-60 transition hover:bg-[#25483f]"
        >
          {isPending ? "Salvando..." : campaignId ? "Atualizar campanha" : "Criar campanha"}
        </button>
        <Link href="/admin/campanhas" className="rounded-full border border-emerald-950/15 px-6 py-3 font-bold text-[#60716b] transition hover:bg-[#f7f8f5]">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
