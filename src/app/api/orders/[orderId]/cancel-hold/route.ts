import { getCurrentUser } from "@/lib/auth";
import { jsonError, notFound, unauthorized } from "@/lib/http";
import { cancelHold } from "@/lib/orders";


export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return unauthorized();
    const { orderId } = await params;
    const order = await cancelHold(user.id, orderId);
    if (!order) return notFound("order");
    return Response.json(order);
  } catch (error) {
    return jsonError(error);
  }
}
