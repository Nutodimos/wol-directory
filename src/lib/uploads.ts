import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getCloudinaryConfig,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";

const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15MB before client compression
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5MB

export async function compressImageToJpeg(
  file: File,
  kind: "avatar" | "work-photo",
): Promise<File> {
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.25,
    maxWidthOrHeight: kind === "avatar" ? 800 : 1200,
    fileType: "image/jpeg",
    useWebWorker: true,
    initialQuality: 0.82,
  });

  return new File([compressed], `${crypto.randomUUID()}.jpg`, {
    type: "image/jpeg",
  });
}

async function uploadToCloudinary(
  file: File,
  folder: "avatars" | "work-photos",
): Promise<string> {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", `wol-directory/${folder}`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const result = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !result.secure_url) {
    console.error("Cloudinary upload error:", result.error?.message);
    throw new Error("Could not upload photo. Please try again.");
  }

  return result.secure_url;
}

export async function uploadImageAsset(
  file: File,
  bucket: "avatars" | "work-photos",
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file (JPG or PNG).");
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("Image must be 15MB or smaller before compression.");
  }

  const kind = bucket === "avatars" ? "avatar" : "work-photo";
  const jpegFile = await compressImageToJpeg(file, kind);

  // Prefer Cloudinary for images when configured (faster CDN thumbnails + face-crop avatars).
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(jpegFile, bucket);
  }

  if (!isSupabaseConfigured()) {
    throw new Error(
      "Service submissions are temporarily unavailable. Please try again shortly.",
    );
  }

  const path = `${crypto.randomUUID()}.jpg`;
  const supabase = createClient();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, jpegFile, { contentType: "image/jpeg", upsert: false });

  if (error) {
    throw new Error("Could not upload photo. Please try again.");
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadPdfCv(file: File): Promise<string> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new Error("Please upload a PDF file for your CV.");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error("PDF CV must be 5MB or smaller.");
  }
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Service submissions are temporarily unavailable. Please try again shortly.",
    );
  }

  const path = `${crypto.randomUUID()}.pdf`;
  const supabase = createClient();
  const { error } = await supabase.storage
    .from("cvs")
    .upload(path, file, { contentType: "application/pdf", upsert: false });

  if (error) {
    throw new Error("Could not upload PDF CV. Please try again.");
  }

  const { data } = supabase.storage.from("cvs").getPublicUrl(path);
  return data.publicUrl;
}
