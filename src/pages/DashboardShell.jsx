import { useNavigate } from "react-router-dom";
import { useAuthUser } from "../hooks/useAuthUser";
import RequireAuth from "../components/RequireAuth";
import DashboardPage from "./DashboardPage";
import LogoutButton from "./LogoutButton";

export default function DashboardShell() {
  const navigate = useNavigate();
  const { loading } = useAuthUser();

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <RequireAuth>
      <div>
        <div style={{ padding: 12, display: "flex", justifyContent: "flex-end" }}>
          <LogoutButton onDone={() => navigate("/")} />
        </div>
        <DashboardPage />
      </div>
    </RequireAuth>
  );
}

