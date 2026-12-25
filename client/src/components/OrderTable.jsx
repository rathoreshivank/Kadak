import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/formatCurrency.js";
import Badge from "./ui/Badge.jsx";
import Skeleton from "./ui/Skeleton.jsx";
export default function OrderTable({ orders, renderStatus, loading }) {
  const columns = [
    "Order",
    ...(renderStatus ? ["Customer"] : []),
    "Date",
    "Items",
    "Total",
    "Payment",
    "Status",
  ];
  return (
    <div className="overflow-x-auto">
      <table className="ledger whitespace-nowrap max-md:block">
        <thead className="max-md:sr-only">
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="max-md:block">
          {!loading &&
            orders.map((order) => (
              <tr
                key={order._id}
                className="max-md:grid max-md:grid-cols-2 max-md:items-center max-md:border-b max-md:border-border max-md:py-5 max-md:[&>td]:border-0 max-md:[&>td]:py-2 max-md:[&>td]:pr-0"
              >
                <td className="max-md:font-medium">
                  <Link className="underline underline-offset-4" to={`/orders/${order._id}`}>
                    #{order._id.slice(-8).toUpperCase()}
                  </Link>
                </td>
                {renderStatus && (
                  <td className="max-md:order-last max-md:col-span-2 max-md:whitespace-normal max-md:wrap-anywhere">
                    {order.user?.name || "Unavailable"}
                    <br />
                    {order.user?.email}
                  </td>
                )}
                <td>
                  {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                </td>
                <td>
                  <span className="md:hidden">Items · </span>
                  {order.items.reduce((sum, i) => sum + i.quantity, 0)}
                </td>
                <td>{formatCurrency(order.totalAmount)}</td>
                <td>
                  <span className="block text-muted md:hidden">Payment</span>
                  <Badge
                    variant={
                      order.paymentStatus === "Paid"
                        ? "mist"
                        : order.paymentStatus === "Failed"
                          ? "soldOut"
                          : "default"
                    }
                  >
                    {order.paymentStatus}
                  </Badge>
                  <span className="ml-2 text-label uppercase tracking-caps text-muted">
                    {order.paymentMethod === "cod" ? "COD" : "Online"}
                  </span>
                </td>
                <td>
                  <span className="block text-muted md:hidden">Order status</span>
                  {renderStatus ? renderStatus(order) : <Badge>{order.status}</Badge>}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      {loading && (
        <Skeleton rows={6} height={renderStatus ? "h-19" : "h-15"} columns={columns.length} />
      )}
    </div>
  );
}
