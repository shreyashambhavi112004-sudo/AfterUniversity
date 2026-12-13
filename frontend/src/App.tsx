import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar/Navbar";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage/LoginPage";
import RegisterPage from "./pages/RegisterPage/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage/VerifyEmailPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage/ForgotPasswordPage";
import ProfilePage from "./pages/ProfilePage/ProfilePage";
import MarketplacePage from "./pages/MarketplacePage";
import MarketplaceItemPage from "./pages/MarketplaceItemPage/MarketplaceItemPage";
import MarketplaceSellingPage from "./pages/MarketplaceSellingPage/MarketplaceSellingPage";
import MarketplaceBuyingPage from "./pages/MarketplaceBuyingPage/MarketplaceBuyingPage";
import LettingsPage from "./pages/LettingsPage";
import EventsPage from "./pages/EventsPage/EventsPage";
import BlogsPage from "./pages/BlogsPage/BlogsPage";
import JobsPage from "./pages/JobsPage/JobsPage";
import JobDetailPage from "./pages/JobDetailPage/JobDetailPage";
import StudentDashboard from "./pages/Dashboard/StudentDashboard";
import EmployerDashboard from "./pages/Dashboard/EmployerDashboard";
import AdminDashboard from "./pages/Dashboard/AdminDashboard";
import PageNotFound from "./pages/PageNotFound/PageNotFound";


function App() {

  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />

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
        <Route path="/marketplace/item/:id" element={<MarketplaceItemPage />} />

        <Route
          path="/marketplace/selling"
          element={
            <ProtectedRoute>
              <MarketplaceSellingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/marketplace/buying"
          element={<MarketplaceBuyingPage />}
        />

        <Route
          path="/marketplace/lettings"
          element={<LettingsPage />}
        />

        <Route path="/events" element={<EventsPage />} />
        <Route path="/blogs" element={<BlogsPage />} />

        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </>
  );
}

export default App;