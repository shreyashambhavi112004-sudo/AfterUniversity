import { useAuth } from "../../context/AuthContext";
import "./EmployerDashboard.css";

function EmployerDashboard() {
  const { user } = useAuth();

  return (
    <main className="employer-dashboard">
      <header className="employer-dashboard__header">
        <h1 className="employer-dashboard__title">Employer dashboard</h1>
        {user ? (
          <p className="employer-dashboard__welcome">
            Welcome back, {user.name}.
          </p>
        ) : null}
      </header>
    </main>
  );
}

export default EmployerDashboard;
