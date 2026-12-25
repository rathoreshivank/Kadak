import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAllOrders, updateOrderStatus } from "../../api/orders.js";
import AdminNav from "../../components/admin/AdminNav.jsx";
import Pager from "../../components/admin/Pager.jsx";
import OrderTable from "../../components/OrderTable.jsx";
import ErrorMessage from "../../components/ui/ErrorMessage.jsx";

const statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
export default function AdminOrdersPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const { data, isFetching, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: ["adminOrders", { status, page }],
    queryFn: () => getAllOrders({ status, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });
  const mutation = useMutation({
    mutationFn: ({ id, next }) => updateOrderStatus(id, next),
    onSuccess: async (_, { id }) => {
      toast.success("Order updated");
      await Promise.all(
        [["adminOrders"], ["orders"], ["order", id]].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: (err) => toast.error(err.message),
  });
  return (
    <section className="page-shell py-12">
      <AdminNav />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-5">
        <h1 className="text-display-lg">Orders</h1>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <p className="mb-6 text-muted">
        Online orders must be paid before shipping; COD orders are marked Paid on delivery.
      </p>
      {error && <ErrorMessage message={error.message} />}
      <div
        aria-busy={isFetching}
        className={`border-t transition-opacity ${isFetching && !isLoading ? "refreshing" : "border-transparent"}`}
      >
        <OrderTable
          orders={data?.orders || []}
          loading={isLoading}
          renderStatus={(order) => (
            <select
              aria-label={`Order status ${order._id}`}
              disabled={mutation.isPending || isPlaceholderData}
              value={order.status}
              onChange={(e) => mutation.mutate({ id: order._id, next: e.target.value })}
            >
              {statuses.map((s) => (
                <option
                  key={s}
                  disabled={
                    order.paymentMethod !== "cod" &&
                    order.paymentStatus !== "Paid" &&
                    ["Shipped", "Delivered"].includes(s)
                  }
                >
                  {s}
                </option>
              ))}
            </select>
          )}
        />
        {data && !data.orders.length && <p className="py-10">No orders in this view.</p>}
      </div>
      <Pager page={page} data={data} setPage={setPage} />
    </section>
  );
}
