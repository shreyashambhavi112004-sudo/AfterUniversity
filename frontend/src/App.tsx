import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar/Navbar";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage/LoginPage";
import MarketplacePage from "./pages/MarketplacePage";
import LettingsPage from "./pages/LettingsPage";
import SellingPage from "./pages/SellingPage";
import BuyingPage from "./pages/BuyingPage";
import StudentDashboard from "./pages/Dashboard/StudentDashboard";
import EmployerDashboard from "./pages/Dashboard/EmployerDashboard";
import AdminDashboard from "./pages/Dashboard/AdminDashboard";


function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/dashboard/student"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/employer"
          element={
            <ProtectedRoute roles={["employer"]}>
              <EmployerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="/marketplace" element={<MarketplacePage />} />

        <Route
          path="/marketplace/lettings"
          element={<LettingsPage />}
        />

        <Route
          path="/marketplace/selling"
          element={<SellingPage />}
        />

        <Route
          path="/marketplace/buying"
          element={<BuyingPage />}
        />
      </Routes>
    </>
  );
}

export default App;