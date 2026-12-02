"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export type UploadResult = {
  success: true;
  url: string;
} | {
  success: false;
  error: string;
};

export async function uploadCampaignImage(formData: FormData): Promise<UploadResult> {
  const file = formData.get("image") as File | null;
  if (!file || file.size === 0 || file.name === "") {
    return { success: false, error: "Nenhum arquivo selecionado." };
  }

  // Validar tamanho
  if (file.size > MAX_FILE_SIZE) {
    return { success: false, error: "A imagem deve ter no máximo 5 MB." };
  }

  // Validar MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { success: false, error: "Tipo de arquivo não permitido. Use JPG, PNG ou WEBP." };
  }

  // Validar extensão
  const fileName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  if (!hasValidExtension) {
    return { success: false, error: "Extensão de arquivo não permitida. Use .jpg, .jpeg, .png ou .webp." };
  }

  const supabase = createSupabaseServerClient();

  const fileExt = fileName.slice(fileName.lastIndexOf("."));
  const fileNameUnique = `${crypto.randomUUID()}${fileExt}`;
  const filePath = `campaign-assets/${fileNameUnique}`;

  const { error: uploadError } = await supabase.storage
    .from("campaign-assets")
    .upload(filePath, file, {
      contentType: file.type,
      cacheControl: "3600",
    });

  if (uploadError) {
    return { success: false, error: "Erro ao enviar a imagem para o armazenamento." };
  }

  const { data: urlData } = supabase.storage
    .from("campaign-assets")
    .getPublicUrl(filePath);

  return { success: true, url: urlData.publicUrl };
}
