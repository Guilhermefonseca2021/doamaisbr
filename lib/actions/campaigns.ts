"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AsaasRequestError, cancelActiveCheckout, cancelPendingPayment } from "@/lib/asaas/client";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

const campaignSchema = z.object({
  title: z.string().min(1, "O título é obrigatório."),
  slug: z.string().min(1, "O slug é obrigatório."),
  description: z.string().min(1, "A descrição é obrigatória."),
  content: z.string().optional(),
  coverImage: z.string().optional().nullable(),
  pixKey: z.string().trim().max(200).optional().nullable(),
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

export async function deleteCampaign(
  id: string,
): Promise<{ success: true; message: string } | { error: string }> {
  const service = new CampaignService(repositories.campaigns);
  try {
    const campaign = await repositories.campaigns.findById(id);
    if (!campaign) return { error: "A campanha não foi encontrada ou já foi excluída." };

    if (campaign.status === "PUBLISHED") {
      await service.update(id, { status: "DRAFT" });
      revalidatePath("/admin/campanhas");
      revalidatePath("/campanhas");
      revalidatePath("/");
      revalidatePath(`/campanhas/${campaign.slug}`);
    }

    const payments = await repositories.donations.findCampaignDeletionPayments(id);
    const closedPaymentIds: string[] = [];

    for (const payment of payments) {
      if (payment.attemptStatus === "CREATING") {
        return {
          error: "Há uma tentativa de pagamento em andamento. A campanha foi despublicada, mas não foi excluída. Aguarde a conclusão da tentativa e tente novamente.",
        };
      }

      if (payment.attemptStatus === "REJECTED") {
        closedPaymentIds.push(payment.donationId);
        continue;
      }

      if (payment.paymentStatus === "PENDING" || payment.paymentStatus === "OVERDUE") {
        if (payment.checkoutId) {
          await cancelActiveCheckout(payment.checkoutId, payment.donationId);
        } else if (payment.paymentId) {
          await cancelPendingPayment(payment.paymentId, payment.donationId);
        } else {
          return {
            error: "Não foi possível localizar a cobrança pendente no Asaas. A campanha foi despublicada, mas os registros foram mantidos por segurança.",
          };
        }

        await repositories.donations.confirmCampaignPaymentCancellation(payment.donationId);
        closedPaymentIds.push(payment.donationId);
        continue;
      }

      if (payment.paymentStatus === "CANCELLED" || payment.paymentStatus === "EXPIRED") {
        closedPaymentIds.push(payment.donationId);
      }
    }

    await service.delete(id, closedPaymentIds);
    revalidatePath("/admin/campanhas");
    revalidatePath("/campanhas");
    revalidatePath("/");
    revalidatePath(`/campanhas/${campaign.slug}`);
    return { success: true, message: "Campanha excluída com sucesso." };
  } catch (caught) {
    console.error("[admin] campaign deletion failed", {
      campaignId: id,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
    });
    const error = caught instanceof AsaasRequestError
      ? `A campanha foi despublicada, mas não foi excluída porque o Asaas não confirmou o cancelamento. ${caught.message}`
      : caught instanceof Error
        ? caught.message
        : "Não foi possível excluir a campanha.";
    return { error };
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
  redirect("/admin/campanhas?success=created");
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
  redirect("/admin/campanhas?success=updated");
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

export async function deleteCampaignsBulk(formData: FormData) {
  const ids = (formData.get("ids") as string ?? "").split(",").filter(Boolean);
  if (ids.length === 0) {
    return { error: { formErrors: ["Nenhuma campanha selecionada."] } };
  }

  for (const id of ids) {
    // 1. Despublica a campanha (exigência do banco para exclusão segura)
    await repositories.campaigns.update(id, { status: "DRAFT" });
    // 2. Remove apenas doações pendentes da campanha (mantém pagas no histórico)
    await repositories.donations.deletePendingByCampaignId(id);
    // 3. Depois remove a campanha (doações pagas ficam com campaign_id null no histórico)
    await repositories.campaigns.delete(id);
  }

  revalidatePath("/admin/campanhas");
  return { success: true, deleted: ids.length };
}

export async function deleteCampaignById(id: string) {
  // 1. Despublica a campanha (exigência do banco para exclusão segura)
  await repositories.campaigns.update(id, { status: "DRAFT" });
  // 2. Remove apenas doações pendentes da campanha (mantém pagas no histórico)
  await repositories.donations.deletePendingByCampaignId(id);
  // 3. Depois remove a campanha
  await repositories.campaigns.delete(id);
  revalidatePath("/admin/campanhas");
  return { success: true as const, message: "Campanha excluída com sucesso." };
}

export async function deleteCampaignsBulkFormAction(formData: FormData): Promise<void> {
  await deleteCampaignsBulk(formData);
  redirect("/admin/campanhas?success=deleted");
}
