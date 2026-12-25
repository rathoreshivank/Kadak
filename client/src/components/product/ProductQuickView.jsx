import { useQuery } from "@tanstack/react-query";
import { getProductBySlug } from "../../api/products.js";
import Modal from "../ui/Modal.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import ProductPurchase from "./ProductPurchase.jsx";
export default function ProductQuickView({ product: { slug }, onClose }) {
  const { data, error } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductBySlug(slug),
  });
  return (
    <Modal title="Quick view" onClose={onClose}>
      {error || (data && !data.variants) ? (
        <ErrorMessage message={error?.message || "Product unavailable."} />
      ) : data ? (
        <ProductPurchase product={data} onClose={onClose} />
      ) : (
        <Skeleton rows={1} columns={2} height="h-96" />
      )}
    </Modal>
  );
}
