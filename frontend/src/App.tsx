import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { useAuth } from "./lib/auth";
import { Churn } from "./pages/Churn";
import { Clv } from "./pages/Clv";
import { CustomerDetail } from "./pages/CustomerDetail";
import { Customers } from "./pages/Customers";
import { Dashboard } from "./pages/Dashboard";
import { Import } from "./pages/Import";
import { Login } from "./pages/Login";
import { Pricing } from "./pages/Pricing";
import { Recommendations } from "./pages/Recommendations";
import { Register } from "./pages/Register";
import { Segments } from "./pages/Segments";
import { Settings } from "./pages/Settings";

function Protected() {
  const { ready, workspace } = useAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-muted">
        Memuat workspace…
      </div>
    );
  }

  if (!workspace) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<Protected />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="import" element={<Import />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="segments" element={<Segments />} />
          <Route path="churn" element={<Churn />} />
          <Route path="clv" element={<Clv />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
