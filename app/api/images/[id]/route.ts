import PostImage from "@/database/image.model";
import { connectToDatabase } from "@/lib/mongoose";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 404 });
  await connectToDatabase();
  const image = await PostImage.findById(id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400" },
  });
}
