import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getMyOrders } from "../api/orders.js";
import OrderTable from "../components/OrderTable.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
export default function OrdersPage() {
  const { data, error, isLoading } = useQuery({ queryKey: ["orders", "my"], queryFn: getMyOrders });
  return (
    <section className="page-shell py-section">
      <h1 className="mb-10 text-display-lg">My orders</h1>
      {error ? (
        <ErrorMessage message={error.message} />
      ) : data && !data.orders.length ? (
        <EmptyState
          title="No orders yet"
          action={
            <Link className="action" to="/shop">
              Shop Coffee & Chai
            </Link>
          }
        />
      ) : (
        <OrderTable loading={isLoading} orders={data?.orders || []} />
      )}
    </section>
  );
}
