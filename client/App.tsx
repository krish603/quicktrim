import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import CustomerLogin from "./pages/CustomerLogin";
import BarberLogin from "./pages/BarberLogin";
import CustomerDashboard from "./pages/CustomerDashboard";
import CustomerQueue from "./pages/CustomerQueue";
import BarberDashboard from "./pages/BarberDashboard";

// Protected route component
function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route
        path="/customer/login"
        element={user && user.role === 'customer' ? <Navigate to="/customer/dashboard" replace /> : <CustomerLogin />}
      />
      <Route
        path="/barber/login"
        element={user && user.role === 'barber' ? <Navigate to="/barber/dashboard" replace /> : <BarberLogin />}
      />
      <Route
        path="/customer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer/queue"
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerQueue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/barber/dashboard"
        element={
          <ProtectedRoute allowedRoles={['barber']}>
            <BarberDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-gray-50">
          <AppRoutes />
          <Toaster />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
