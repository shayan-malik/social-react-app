import { Navigate } from "react-router-dom";
import { useAuthUser } from "../hooks/useAuthUser";

export default function RequireAuth({ children }) {
  const { user, loading } = useAuthUser();

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

