import { Navigate, Outlet, useLocation } from "react-router-dom";
import Skeleton from "../ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminRoute() {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();

  const location = useLocation();
  if (isLoading) {
    return (
      <div className="page-shell py-12">
        <Skeleton />
      </div>
    );
  }

  if (!isAuthenticated)
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
