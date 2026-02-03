import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';

// Layouts
import Layout from './layouts/Layout';
import AuthLayout from './layouts/AuthLayout';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/dashboard/Dashboard';
import Profile from './pages/profile/Profile';
import Comunicados from './pages/comunicados/Comunicados';
import Pagamentos from './pages/pagamentos/Pagamentos';
import Reservas from './pages/reservas/Reservas';
import Votacoes from './pages/votacoes/Votacoes';
import Tickets from './pages/tickets/Tickets';
import Assembleias from './pages/assembleias/Assembleias';
import ComissaoDashboard from './pages/comissao/Dashboard';
import ComissaoPagamentos from './pages/comissao/Pagamentos';
import ComissaoReservas from './pages/comissao/Reservas';
import ComissaoMoradores from './pages/comissao/Moradores';
import NotFound from './pages/NotFound';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" />;
};

// Role-based Route Component
const RoleRoute = ({ children, roles }) => {
  const { user } = useAuthStore();
  return user && roles.includes(user.role) ? children : <Navigate to="/dashboard" />;
};

function App() {
  const { isAuthenticated, verifyToken, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verify token on app load
    const verify = async () => {
      try {
        await verifyToken();
      } catch (error) {
        logout();
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected Routes */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          
          {/* Morador Routes */}
          <Route path="/comunicados" element={<Comunicados />} />
          <Route path="/pagamentos" element={<Pagamentos />} />
          <Route path="/reservas" element={<Reservas />} />
          <Route path="/votacoes" element={<Votacoes />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/assembleias" element={<Assembleias />} />

          {/* Commission Routes */}
          <Route element={<RoleRoute roles={['comissao', 'admin']}><ComissaoDashboard /></RoleRoute>}>
            <Route path="/comissao/dashboard" element={<ComissaoDashboard />} />
            <Route path="/comissao/pagamentos" element={<ComissaoPagamentos />} />
            <Route path="/comissao/reservas" element={<ComissaoReservas />} />
            <Route path="/comissao/moradores" element={<ComissaoMoradores />} />
          </Route>
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Toaster position="top-right" />
    </BrowserRouter>
  );
}

export default App;
