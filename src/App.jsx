import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import LandingPage from "./pages/LandingPage";
import BrandsPage from "./pages/BrandsPage";
import DashboardPage from "./pages/DashboardPage";
import ContentCalendarPage from "./pages/ContentCalendarPage";
import SuppliersPage from "./pages/SuppliersPage";
import ProductsPage from "./pages/ProductsPage";
import InventoryPage from "./pages/InventoryPage";
import MissingPage from "./pages/MissingPage";
import FinancePage from "./pages/FinancePage";
import ReportsPage from "./pages/ReportsPage";
import OrdersPage from "./pages/OrdersPage";
import FeedSimulatorPage from "./pages/FeedSimulatorPage";
import BrandSettingsPage from "./pages/BrandSettingsPage";
import ProtectedRoute from "./routes/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

function AppRoutes() {
  const { user, loading } = useAuth();
  const [loginUnlocked, setLoginUnlocked] = useState(false);
  const navigate = useNavigate();
  if (loading) return <div className="app-loader"><span className="loader" />Cargando Multi-Store...</div>;

  return <Routes>
    <Route path="/" element={<LandingPage onAdminAccess={() => { setLoginUnlocked(true); navigate("/login"); }} />} />
    <Route path="/login" element={user ? <Navigate to="/brands" replace /> : loginUnlocked ? <LoginPage /> : <Navigate to="/" replace />} />
    <Route element={<ProtectedRoute />}>
      <Route path="/brands" element={<BrandsPage />} />
      <Route path="/brand/:brandId" element={<DashboardPage />} />
      <Route path="/brand/:brandId/calendar" element={<ContentCalendarPage />} />
      <Route path="/brand/:brandId/feed" element={<FeedSimulatorPage />} />
      <Route path="/brand/:brandId/settings" element={<BrandSettingsPage />} />
      <Route path="/brand/:brandId/suppliers" element={<SuppliersPage />} />
      <Route path="/brand/:brandId/products" element={<ProductsPage />} />
      <Route path="/brand/:brandId/inventory" element={<InventoryPage />} />
      <Route path="/brand/:brandId/missing" element={<MissingPage />} />
      <Route path="/brand/:brandId/finance" element={<FinancePage />} />
      <Route path="/brand/:brandId/reports" element={<ReportsPage />} />
      <Route path="/brand/:brandId/orders" element={<OrdersPage />} />
    </Route>
    <Route path="*" element={<Navigate to={user ? "/brands" : "/"} replace />} />
  </Routes>;
}

export default function App() { return <AppRoutes />; }
