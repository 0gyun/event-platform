import { jsonError, notFound } from "@/lib/http";
import { getEventBySlug } from "@/lib/orders";


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const event = await getEventBySlug(slug);
    if (!event) return notFound("event");
    return Response.json(event);
  } catch (error) {
    return jsonError(error);
  }
}
