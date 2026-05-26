import { Navigate } from "react-router-dom";
import { useAuth, Role } from "../context/authStore";

export default function ProtectedRoute({ children, roles }: { children: JSX.Element; roles?: Role[] }) {
  const { token, user } = useAuth();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
