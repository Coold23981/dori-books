import { config, json, sameOrigin } from "../../../../lib/server";
import { isAdmin } from "../../../../lib/admin";
import { readBodyLimited, RequestBodyError } from "../../../../lib/request-security";
import { imageDimensions, type ImageKind } from "../../../../lib/image-validation";

const extensions: Record<ImageKind, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(request: Request) {
  if (!await isAdmin()) return json("Forbidden", 403);
  if (!sameOrigin(request)) return json("Invalid origin", 403);
  const bucket = config().BUCKET;
  if (!bucket) return json("Image storage unavailable", 503);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) return json("Use a multipart upload.", 415);
  let form: FormData;
  try {
    const body = await readBodyLimited(request, 8_500_000);
    form = await new Response(body.buffer as ArrayBuffer, { headers: { "Content-Type": contentType } }).formData();
  } catch (error) {
    return error instanceof RequestBodyError ? json(error.message, error.status) : json("Invalid upload.");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 8_000_000 || !(file.type in extensions)) {
    return json("Use a JPEG, PNG or WebP under 8 MB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!imageDimensions(bytes, file.type)) return json("The image file is invalid or too large.");
  const kind = file.type as ImageKind;
  const key = `artwork-${crypto.randomUUID()}.${extensions[kind]}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType: kind } });
  return Response.json({ key });
}
