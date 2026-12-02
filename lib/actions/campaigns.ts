"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

const campaignSchema = z.object({
  title: z.string().min(1, "O título é obrigatório."),
  slug: z.string().min(1, "O slug é obrigatório."),
  description: z.string().min(1, "A descrição é obrigatória."),
  content: z.string().optional(),
  coverImage: z.string().optional().nullable(),
  goalAmount: z.coerce.number().positive("A meta deve ser maior que zero."),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  featured: z.boolean().default(false),
  publishedAt: z.string().optional().nullable(),
});

export type CampaignFormInput = z.infer<typeof campaignSchema>;

export async function createCampaign(input: CampaignFormInput) {
  const parsed = campaignSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const service = new CampaignService(repositories.campaigns);
  try {
    await service.create(parsed.data as never);
    revalidatePath("/admin/campanhas");
    return { success: true };
  } catch (caught) {
    return { error: { formErrors: [caught instanceof Error ? caught.message : "Erro ao criar campanha."] } };
  }
}

export async function updateCampaign(id: string, input: CampaignFormInput) {
  const parsed = campaignSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const service = new CampaignService(repositories.campaigns);
  try {
    await service.update(id, parsed.data as never);
    revalidatePath("/admin/campanhas");
    revalidatePath(`/admin/campanhas/${id}`);
    return { success: true };
  } catch (caught) {
    return { error: { formErrors: [caught instanceof Error ? caught.message : "Erro ao atualizar campanha."] } };
  }
}

export async function deleteCampaign(id: string) {
  const service = new CampaignService(repositories.campaigns);
  try {
    await service.delete(id);
    revalidatePath("/admin/campanhas");
    return { success: true };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "Erro ao excluir campanha." };
  }
}

export async function toggleCampaignStatus(id: string, status: "DRAFT" | "PUBLISHED") {
  const service = new CampaignService(repositories.campaigns);
  try {
    await service.update(id, { status });
    revalidatePath("/admin/campanhas");
    return { success: true };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "Erro ao alterar status da campanha." };
  }
}

export async function toggleCampaignFeatured(id: string, featured: boolean) {
  const service = new CampaignService(repositories.campaigns);
  try {
    await service.update(id, { featured });
    revalidatePath("/admin/campanhas");
    return { success: true };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "Erro ao atualizar destaque." };
  }
}

// Wrapper actions para uso direto em <form action={...}>
export async function createCampaignFormAction(formData: FormData) {
  const input = {
    title: formData.get("title") as string,
    slug: formData.get("slug") as string,
    description: formData.get("description") as string,
    content: formData.get("content") as string,
    coverImage: (formData.get("coverImage") as string) || null,
    goalAmount: Number(formData.get("goalAmount")),
    status: (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT",
    featured: formData.get("featured") === "on",
    publishedAt: (formData.get("publishedAt") as string) || undefined,
  };

  const result = await createCampaign(input);
  if ("formErrors" in (result.error ?? {})) {
    return { error: result.error };
  }
  redirect("/admin/campanhas");
}

export async function updateCampaignFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  const input = {
    title: formData.get("title") as string,
    slug: formData.get("slug") as string,
    description: formData.get("description") as string,
    content: formData.get("content") as string,
    coverImage: (formData.get("coverImage") as string) || null,
    goalAmount: Number(formData.get("goalAmount")),
    status: (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT",
    featured: formData.get("featured") === "on",
    publishedAt: (formData.get("publishedAt") as string) || undefined,
  };

  const result = await updateCampaign(id, input);
  if ("formErrors" in (result.error ?? {})) {
    return { error: result.error, id };
  }
  redirect("/admin/campanhas");
}

export async function toggleCampaignStatusFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  const status = (formData.get("status") as "DRAFT" | "PUBLISHED") ?? "DRAFT";
  await toggleCampaignStatus(id, status);
}

export async function deleteCampaignFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  await deleteCampaign(id);
}

export async function toggleCampaignFeaturedFormAction(formData: FormData) {
  const id = formData.get("id") as string;
  const featured = formData.get("featured") === "true";
  await toggleCampaignFeatured(id, featured);
}
