import { useQuery } from "@tanstack/react-query";
import { authClient } from "./supabase";

const maxBytes = 5 * 1024 ** 2;
const bucket = "profile-avatars";
const pathFor = (owner: string) => `${owner}/avatar.jpg`;
export const avatarKey = (owner?: string) => ["private", owner, "avatar"] as const;

async function ownerBucket(owner: string) {
  const client = await authClient();
  const { data } = await client.auth.getSession();
  if (data.session?.user.id !== owner) throw new Error("Phiên đăng nhập đã thay đổi.");
  return client.storage.from(bucket);
}

export function useAccountAvatar(owner?: string) {
  return useQuery({
    queryKey: avatarKey(owner), enabled: !!owner, retry: false, staleTime: 60_000, gcTime: 0,
    queryFn: async () => {
      const { data, error } = await (await ownerBucket(owner!)).download(pathFor(owner!));
      if (error) {
        if ("status" in error && String(error.status) === "404" || /object not found/i.test(error.message)) return null;
        throw error;
      }
      return data;
    },
  });
}

export async function prepareAvatar(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > maxBytes) {
    throw new Error("Chọn ảnh JPEG, PNG hoặc WebP tối đa 5 MB.");
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    if (bitmap.width * bitmap.height > 20_000_000) throw new Error("Ảnh đại diện vượt 20 megapixel.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Không thể chuẩn bị ảnh đại diện.");
    const side = Math.min(bitmap.width, bitmap.height);
    context.fillStyle = "white";
    context.fillRect(0, 0, 256, 256);
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
    return await new Promise<File>((resolve, reject) => canvas.toBlob((blob) =>
      blob ? resolve(new File([blob], "avatar.jpg", { type: "image/jpeg" })) : reject(new Error("Không thể mã hóa ảnh đại diện.")),
    "image/jpeg", .9));
  } finally {
    bitmap.close();
  }
}

export async function writeAvatar(owner: string, file?: File) {
  const storage = await ownerBucket(owner);
  const { error } = file
    ? await storage.upload(pathFor(owner), file, { upsert: true, contentType: "image/jpeg", cacheControl: "0" })
    : await storage.remove([pathFor(owner)]);
  if (error) throw error;
}
