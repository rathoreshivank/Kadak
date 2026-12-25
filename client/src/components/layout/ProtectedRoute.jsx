import { Navigate, Outlet, useLocation } from "react-router-dom";
import Skeleton from "../ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  const location = useLocation();
  if (isLoading) {
    return (
      <div className="page-shell py-12">
        <Skeleton />
      </div>
    );
  }

  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  );
}
