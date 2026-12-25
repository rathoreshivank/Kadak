import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getOrderById } from "../api/orders.js";
import OrderItems from "../components/OrderItems.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import Badge from "../components/ui/Badge.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
export default function OrderDetailPage() {
  const { id } = useParams();
  const validId = /^[a-f0-9]{24}$/i.test(id);
  const { data: order, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id),
    enabled: validId,
    retry: false,
  });
  const a = order?.shippingAddress;
  return (
    <section className="page-shell py-12">
      <Link to="/orders" className="caps underline underline-offset-4">
        My orders
      </Link>
      <h1 className="my-7 text-display-lg">Order #{id.slice(-8).toUpperCase()}</h1>
      {!validId ? (
        <ErrorMessage message="Order not found." />
      ) : error ? (
        <ErrorMessage
          message={
            error.status === 403
              ? "You don’t have access to this order."
              : [400, 404].includes(error.status)
                ? "Order not found."
                : error.message
          }
        />
      ) : !order ? (
        <Skeleton rows={3} columns={2} height="h-28" />
      ) : (
        <div className="grid items-start gap-10 md:grid-cols-2">
          <div>
            <OrderItems items={order.items} total={order.totalAmount} />
          </div>
          <aside className="space-y-4 bg-bg-warm p-7 wrap-anywhere">
            <p>
              Order <Badge>{order.status}</Badge>
            </p>
            <p>
              Payment <Badge variant="mist">{order.paymentStatus}</Badge>
            </p>
            <p>
              Method · {order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}
            </p>
            {order.paymentMethod === "cod" && order.paymentStatus === "Pending" && (
              <p className="text-sm text-muted">Pay in cash when your order is delivered.</p>
            )}
            {order.paidAt && <p>Paid on {new Date(order.paidAt).toLocaleString("en-IN")}</p>}
            {order.paymentInfo?.razorpayOrderId && (
              <p>Razorpay order · {order.paymentInfo.razorpayOrderId}</p>
            )}
            {order.paymentInfo?.razorpayPaymentId && (
              <p>Payment reference · {order.paymentInfo.razorpayPaymentId}</p>
            )}
            <h2 className="border-t border-border pt-6 text-display">Shipping address</h2>
            <address className="not-italic">
              {a.fullName}
              <br />
              {a.line1}
              <br />
              {a.city}, {a.state} {a.pincode}
              <br />
              {a.phone}
            </address>
          </aside>
        </div>
      )}
    </section>
  );
}
