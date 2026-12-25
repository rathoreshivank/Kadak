import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCart } from "../hooks/useCart.js";
import { useAuth } from "../context/AuthContext.jsx";
import { loadRazorpay } from "../utils/loadRazorpay.js";
import { createOrder, verifyPayment } from "../api/orders.js";
import { TOKEN_KEY } from "../api/client.js";
import OrderItems from "../components/OrderItems.jsx";
import Button from "../components/ui/Button.jsx";
import Input from "../components/ui/Input.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

const fields = [
  ["fullName", "Full name", "name"],
  ["phone", "Phone", "tel"],
  ["line1", "Street address", "address-line1"],
  ["city", "City", "address-level2"],
  ["state", "State", "address-level1"],
  ["pincode", "Pincode", "postal-code"],
];
export default function CheckoutPage() {
  const { data, error, busy } = useCart();
  const { user, token } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [phase, setPhase] = useState("");
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    loadRazorpay();
    return () => {
      mounted.current = false;
    };
  }, []);
  const blocked = data?.items.some((i) => i.quantity > i.stock);
  async function submit(e) {
    e.preventDefault();
    if (locked.current || busy || blocked) return;
    const form = new FormData(e.currentTarget);
    const address = Object.fromEntries(fields.map(([name]) => [name, form.get(name).trim()]));
    if (Object.values(address).some((value) => !value))
      return setMessage("Complete all six address fields.");
    if (!/^\d{10}$/.test(address.phone)) return setMessage("Enter a 10-digit phone number.");
    if (!/^\d{6}$/.test(address.pincode)) return setMessage("Enter a 6-digit pincode.");
    locked.current = true;
    setPhase("Creating order…");
    setMessage("");
    function reset() {
      locked.current = false;
      setPhase("");
    }
    const current = () => localStorage.getItem(TOKEN_KEY) === token;
    try {
      if (!(await loadRazorpay()))
        throw new Error(
          "Payment window could not load. Check your connection or browser settings and retry.",
        );
      if (!mounted.current || !current()) return;
      const { order, razorpayOrder, keyId } = await createOrder(address);
      if (!current()) return;
      client.invalidateQueries({ queryKey: ["orders"] });
      if (!mounted.current) return;
      let verifying = false;
      const rzp = new window.Razorpay({
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        name: "Kadak",
        description: "Coffee & Chai Order",
        order_id: razorpayOrder.id,
        prefill: { name: user.name, email: user.email, contact: address.phone },
        modal: {
          ondismiss: () => {
            if (verifying) return;
            reset();
            toast.info("Payment cancelled. You can retry anytime.");
          },
        },
        handler: async (response) => {
          if (verifying || !current()) return;
          verifying = true;
          setPhase("Verifying payment…");
          try {
            await verifyPayment(response);
            if (!current()) return;
            for (const key of ["cart", "orders", "order", "products", "product", "adminOrders"])
              client.invalidateQueries({ queryKey: [key] });
            toast.success("Payment verified");
            if (mounted.current) navigate("/orders/" + order._id, { replace: true });
          } catch {
            setPhase("Verification pending");
            setMessage(
              "Payment could not be confirmed. Check your orders and bank before paying again.",
            );
            client.invalidateQueries({ queryKey: ["orders"] });
          }
        },
      });
      rzp.on("payment.failed", () => {
        setMessage("Payment failed. Retry in the payment window or close it to return.");
        toast.error("Payment failed. Please try again.");
      });
      setPhase("Awaiting payment…");
      rzp.open();
    } catch (err) {
      reset();
      setMessage(err.message);
      client.invalidateQueries({ queryKey: ["cart"] });
    }
  }
  return (
    <section className="page-shell py-12">
      <h1 className="mb-10 text-display-lg">Checkout</h1>
      {error ? (
        <ErrorMessage message={error.message} />
      ) : !data ? (
        <Skeleton columns={2} height="h-40" />
      ) : !data.items.length ? (
        <EmptyState
          title="Your cart is empty"
          action={
            <Link className="action" to="/shop">
              Shop all
            </Link>
          }
        />
      ) : (
        <div className="grid items-start gap-10 md:grid-cols-2">
          <form onSubmit={submit} noValidate>
            <h2 className="mb-6 text-display">Shipping address</h2>
            <fieldset disabled={!!phase} className="grid gap-4 sm:grid-cols-2">
              {fields.map(([name, label, auto]) => (
                <label
                  key={name}
                  className={name === "line1" || name === "pincode" ? "sm:col-span-2" : ""}
                >
                  <span className="caps mb-2 block">{label}</span>
                  <Input
                    required
                    name={name}
                    autoComplete={auto}
                    inputMode={["phone", "pincode"].includes(name) ? "numeric" : "text"}
                    defaultValue={name === "fullName" ? user.name : undefined}
                  />
                </label>
              ))}
            </fieldset>
            <p className="my-5 text-sm text-muted">
              Stock can change until payment. Keep this page open until verification finishes.
            </p>
            {blocked && <ErrorMessage message="Adjust unavailable quantities in your cart." />}
            {message && <ErrorMessage message={message} />}
            <Button type="submit" className="mt-5 w-full" disabled={busy || blocked || !!phase}>
              {phase || "Pay with Razorpay"}
            </Button>
            {phase === "Verification pending" && (
              <Link className="mt-4 block underline" to="/orders">
                Check orders
              </Link>
            )}
          </form>
          <aside className="bg-bg-warm p-6 md:p-9">
            <h2 className="mb-4 text-display">Your order</h2>
            <OrderItems items={data.items} total={data.subtotal} />
          </aside>
        </div>
      )}
    </section>
  );
}
