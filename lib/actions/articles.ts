"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ArticleService } from "@/lib/services/article-service";
import { repositories } from "@/lib/repositories";

const articleSchema = z.object({
  title: z.string().min(1, "O título é obrigatório."),
  slug: z.string().min(1, "O slug é obrigatório."),
  excerpt: z.string().min(1, "O resumo é obrigatório."),
  content: z.string().min(1, "O conteúdo é obrigatório."),
  coverImage: z.string().optional().nullable(),
  category: z.string().min(1, "A categoria é obrigatória."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  publishedAt: z.string().optional().nullable(),
});

export type ArticleFormInput = z.infer<typeof articleSchema>;

export async function createArticle(input: ArticleFormInput) {
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const service = new ArticleService(repositories.articles);
  try {
    await service.create(parsed.data as never);
    revalidatePath("/admin/artigos");
    return { success: true };
  } catch (caught) {
    return { error: { formErrors: [caught instanceof Error ? caught.message : "Erro ao criar artigo."] } };
  }
}

export async function updateArticle(id: string, input: ArticleFormInput) {
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const service = new ArticleService(repositories.articles);
  try {
    await service.update(id, parsed.data as never);
    revalidatePath("/admin/artigos");
    revalidatePath(`/admin/artigos/${id}`);
    return { success: true };
  } catch (caught) {
    return { error: { formErrors: [caught instanceof Error ? caught.message : "Erro ao atualizar artigo."] } };
  }
}

export async function deleteArticle(
  id: string,
): Promise<{ success: true; message: string } | { error: string }> {
  const service = new ArticleService(repositories.articles);
  try {
    const article = await repositories.articles.findById(id);
    if (!article) return { error: "O artigo não foi encontrado ou já foi excluído." };

    await service.delete(id);
    revalidatePath("/admin/artigos");
    revalidatePath("/artigos");
    revalidatePath(`/artigos/${article.slug}`);
    return { success: true, message: "Artigo excluído com sucesso." };
  } catch (caught) {
    console.error("[admin] article deletion failed", {
      articleId: id,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
    });
    return {
      error: caught instanceof Error
        ? caught.message
        : "Não foi possível excluir o artigo.",
    };
  }
}

export async function toggleArticleStatus(id: string, status: "DRAFT" | "PUBLISHED") {
  const service = new ArticleService(repositories.articles);
  try {
    await service.update(id, { status });
    revalidatePath("/admin/artigos");
    return { success: true };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "Erro ao alterar status do artigo." };
  }
}

// Wrapper actions para uso direto em <form action={...}>
export async function createArticleFormAction(formData: FormData) {
  const input = {
    title: formData.get("title") as string,
    slug: formData.get("slug") as string,
    excerpt: formData.get("excerpt") as string,
    content: formData.get("content") as string,
    coverImage: (formData.get("coverImage") as string) || null,
    category: formData.get("category") as string,
    status: (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT",
    publishedAt: (formData.get("publishedAt") as string) || undefined,
  };

  const result = await createArticle(input);
  if ("formErrors" in (result.error ?? {})) {
    return { error: result.error };
  }
  redirect("/admin/artigos?success=created");
}

export async function updateArticleFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  const input = {
    title: formData.get("title") as string,
    slug: formData.get("slug") as string,
    excerpt: formData.get("excerpt") as string,
    content: formData.get("content") as string,
    coverImage: (formData.get("coverImage") as string) || null,
    category: formData.get("category") as string,
    status: (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT",
    publishedAt: (formData.get("publishedAt") as string) || undefined,
  };

  const result = await updateArticle(id, input);
  if ("formErrors" in (result.error ?? {})) {
    return { error: result.error, id };
  }
  redirect("/admin/artigos?success=updated");
}

export async function deleteArticleFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  await deleteArticle(id);
  redirect("/admin/artigos?success=deleted");
}

export async function toggleArticleStatusFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  const status = (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT";
  await toggleArticleStatus(id, status);
}
