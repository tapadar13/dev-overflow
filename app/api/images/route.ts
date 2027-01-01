import sharp from "sharp";
import PostImage from "@/database/image.model";
import { requireMongoUser } from "@/lib/session";
import { limitRequest } from "@/lib/limits";

export async function POST(request: Request) {
  const { _id } = await requireMongoUser();
  await limitRequest("upload", String(_id), 6, 30);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 4000000) return new Response(null, { status: 413 });
  const input = Buffer.from(await request.arrayBuffer());
  if (input.length > 4000000) return new Response(null, { status: 413 });
  const image = sharp(input, { limitInputPixels: 16000000 });
  const info = await image.metadata().catch(() => null);
  if (!info || !["png", "jpeg", "webp"].includes(info.format)) return new Response(null, { status: 415 });
  const bytes = await image.resize({ width: 2000, withoutEnlargement: true }).webp().toBuffer();
  const saved = await PostImage.create({ bytes, owner: _id });
  return Response.json({ url: `/api/images/${saved._id}` });
}
