import { useAuth } from "../../context/AuthContext";
import "./StudentDashboard.css";

function StudentDashboard() {
  const { user } = useAuth();

  return (
    <main className="student-dashboard">
      <header className="student-dashboard__header">
        <h1 className="student-dashboard__title">Student dashboard</h1>
        {user ? (
          <p className="student-dashboard__welcome">Welcome back, {user.name}.</p>
        ) : null}
      </header>
    </main>
  );
}

export default StudentDashboard;
