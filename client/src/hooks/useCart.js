import { useQuery, useMutation, useQueryClient, useIsMutating } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import * as api from "../api/cart.js";
import { TOKEN_KEY } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCartUI } from "../context/CartUIContext.jsx";

const queryKey = ["cart"];
// Responses replace the whole cart. Replay later edits over the last confirmed snapshot.
const queues = new WeakMap();
function edit(cart, { id, quantity }) {
  if (!cart || !id) return cart;
  const items = cart.items.flatMap((item) =>
    item._id !== id
      ? [item]
      : quantity
        ? [{ ...item, quantity, lineTotal: item.price * quantity }]
        : [],
  );
  return {
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
  };
}

export function useCart() {
  const { isAuthenticated, user, token } = useAuth();
  const current = () => token && token === localStorage.getItem(TOKEN_KEY);
  const client = useQueryClient();
  const { openCart } = useCartUI();
  const navigate = useNavigate();
  const location = useLocation();
  const mutationKey = ["cart", user?._id];
  const busy = useIsMutating({ mutationKey }) > 0;
  const query = useQuery({
    queryKey,
    queryFn: api.getCart,
    enabled: isAuthenticated,
    staleTime: 30000,
    refetchOnWindowFocus: !busy,
    refetchOnMount: !busy,
    refetchOnReconnect: !busy,
  });
  function settle(change, result) {
    const queue = queues.get(user);
    if (!queue || !current()) return;
    if (result) queue.snapshot = result;
    queue.pending = queue.pending.filter((c) => c !== change);
    client.setQueryData(queryKey, queue.pending.reduce(edit, queue.snapshot));
    if (!queue.pending.length) queues.delete(user);
  }
  const mutation = useMutation({
    mutationKey,
    scope: { id: "cart-" + user?._id },
    mutationFn: (change) => {
      if (!current()) throw new Error("Session changed");
      if (change.payload) return api.addCartItem(change.payload);
      if (!change.id) return api.clearCart();
      return change.quantity
        ? api.updateCartItem(change.id, change.quantity)
        : api.removeCartItem(change.id);
    },
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey });
      if (!current()) return;
      if (!queues.has(user))
        queues.set(user, { snapshot: client.getQueryData(queryKey), pending: [] });
      queues.get(user).pending.push(change);
      if (change.id) client.setQueryData(queryKey, (cart) => edit(cart, change));
    },
    onError: (error, change) => {
      if (!current()) return;
      settle(change);
      toast.error(error.message);
      client.invalidateQueries({ queryKey, refetchType: queues.has(user) ? "none" : "active" });
    },
    onSuccess: (cart, change) => {
      if (!current()) return;
      settle(change, cart);
      if (change.payload) openCart();
    },
  });
  return {
    ...query,
    busy,
    addItem: (payload, onSuccess) => {
      if (!isAuthenticated) {
        toast.info("Please sign in to add items to your cart");
        navigate("/login", { state: { from: location.pathname + location.search } });
        return;
      }
      mutation.mutate({ payload }, { onSuccess });
    },
    updateItem: (id, quantity) => mutation.mutate({ id, quantity }),
    removeItem: (id) => mutation.mutate({ id, quantity: 0 }),
    clearCart: () => mutation.mutate({}),
  };
}
