import { getCurrentUser } from "@/lib/auth";
import { jsonError, notFound, unauthorized } from "@/lib/http";
import { getOrderForUser } from "@/lib/orders";


export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return unauthorized();
    const { orderId } = await params;
    const order = await getOrderForUser(user.id, orderId);
    if (!order) return notFound("order");
    return Response.json(order);
  } catch (error) {
    return jsonError(error);
  }
}
