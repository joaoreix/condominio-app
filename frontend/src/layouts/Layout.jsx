import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiX, FiLogOut, FiHome, FiFileText, FiDollarSign, FiCalendar, FiVote, FiHeadphones, FiSettings } from 'react-icons/fi';
import useAuthStore from '../store/authStore';

const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const moradoresMenu = [
    { icon: FiHome, label: 'Dashboard', path: '/dashboard' },
    { icon: FiFileText, label: 'Comunicados', path: '/comunicados' },
    { icon: FiDollarSign, label: 'Pagamentos', path: '/pagamentos' },
    { icon: FiCalendar, label: 'Reservas', path: '/reservas' },
    { icon: FiVote, label: 'Votações', path: '/votacoes' },
    { icon: FiHeadphones, label: 'Suporte', path: '/tickets' },
  ];

  const comissaoMenu = [
    { icon: FiHome, label: 'Dashboard Comissão', path: '/comissao/dashboard' },
    { icon: FiDollarSign, label: 'Pagamentos', path: '/comissao/pagamentos' },
    { icon: FiCalendar, label: 'Reservas', path: '/comissao/reservas' },
    { icon: FiFileText, label: 'Moradores', path: '/comissao/moradores' },
  ];

  const menu = user?.role === 'morador' ? moradoresMenu : comissaoMenu;

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white transition-all duration-300 overflow-hidden`}>
        <div className="p-4 flex items-center justify-between">
          {isSidebarOpen && <h1 className="text-xl font-bold">Condomínio+</h1>}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="hover:bg-gray-800 p-2 rounded"
          >
            {isSidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>

        <nav className="mt-8 space-y-2 px-2">
          {menu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2 rounded transition-colors ${
                isActive(item.path)
                  ? 'bg-blue-600'
                  : 'hover:bg-gray-800'
              }`}
            >
              <item.icon size={20} />
              {isSidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-4 left-0 right-0 px-2">
          <Link
            to="/profile"
            className={`flex items-center gap-3 px-4 py-2 rounded transition-colors ${
              isActive('/profile')
                ? 'bg-blue-600'
                : 'hover:bg-gray-800'
            }`}
          >
            <FiSettings size={20} />
            {isSidebarOpen && <span>Perfil</span>}
          </Link>
          <button
            onClick={handleLogout}
            className="w-full mt-2 flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-800 transition-colors text-red-400"
          >
            <FiLogOut size={20} />
            {isSidebarOpen && <span>Sair</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="bg-white shadow-sm p-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">
            {user?.nome || 'Usuário'}
          </h2>
          <span className="text-sm text-gray-600 bg-blue-100 px-3 py-1 rounded-full">
            {user?.role === 'morador' ? '🏠 Morador' : '👔 Comissão'}
          </span>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Layout;
