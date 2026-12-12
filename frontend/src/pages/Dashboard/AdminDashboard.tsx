import { useAuth } from "../../context/AuthContext";
import "./AdminDashboard.css";

function AdminDashboard() {
  const { user } = useAuth();

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard__header">
        <h1 className="admin-dashboard__title">Admin dashboard</h1>
        {user ? (
          <p className="admin-dashboard__welcome">
            Welcome back, {user.name}.
          </p>
        ) : null}
      </header>
    </main>
  );
}

export default AdminDashboard;
