import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import type { Role } from "../../api/client";
import "./ProtectedRoute.css";

interface ProtectedRouteProps {
  /** Roles allowed through. Omit to allow any signed-in user. */
  roles?: Role[];
  children: ReactNode;
}

function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, role } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && (!role || !roles.includes(role))) {
    return (
      <main className="protected-route">
        <div className="protected-route__panel">
          <p className="protected-route__eyebrow">ACCESS DENIED</p>
          <h1 className="protected-route__title">This page isn't for your account.</h1>
          <p className="protected-route__text">
            This area is reserved for {roles.join(" or ")} accounts.
          </p>
          <Link to="/" className="protected-route__link">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

export default ProtectedRoute;
