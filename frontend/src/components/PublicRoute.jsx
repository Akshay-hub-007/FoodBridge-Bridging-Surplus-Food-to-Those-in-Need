import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const dashboardByRole = {
  donor: "/donor/dashboard",
  ngo: "/ngo/dashboard",
  admin: "/admin/dashboard",
};

export default function PublicRoute() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={dashboardByRole[user.role] || "/"} replace />;
  }

  return <Outlet />;
}
