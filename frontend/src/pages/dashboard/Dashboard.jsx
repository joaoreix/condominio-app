import React, { useEffect, useState } from 'react';
import api from '../services/api';
import useAuthStore from '../store/authStore';
import { FiDollarSign, FiCalendar, FiFileText, FiMessageSquare } from 'react-icons/fi';

const Dashboard = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    pagamentos_pendentes: 0,
    reservas_pendentes: 0,
    tickets_abertos: 0,
    comunicados_nao_lidos: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        if (user?.role === 'morador') {
          // Fetch morador stats
          setStats({
            pagamentos_pendentes: 0,
            reservas_pendentes: 0,
            tickets_abertos: 0,
            comunicados_nao_lidos: 0,
          });
        } else {
          // Fetch commission stats
          const response = await api.get('/comissao/dashboard');
          setStats(response.data);
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user?.role]);

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Carregando...</div>;
  }

  const StatCard = ({ icon: Icon, title, value, color }) => (
    <div className={`bg-white rounded-lg shadow p-6 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm">{title}</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
        </div>
        <Icon size={40} className={color.replace('border', 'text')} />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-800">
          Bem-vindo, {user?.nome}! 👋
        </h1>
        <p className="text-gray-600 mt-2">
          {user?.role === 'morador' 
            ? 'Aqui você pode gerenciar suas informações condominiais'
            : 'Painel administrativo do condomínio'
          }
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {user?.role === 'comissao' || user?.role === 'admin' ? (
          <>
            <StatCard
              icon={FiDollarSign}
              title="Pagamentos Pendentes"
              value={stats.pagamentos_pendentes}
              color="border-red-500"
            />
            <StatCard
              icon={FiCalendar}
              title="Reservas Pendentes"
              value={stats.reservas_pendentes}
              color="border-yellow-500"
            />
            <StatCard
              icon={FiMessageSquare}
              title="Tickets Abertos"
              value={stats.tickets_abertos}
              color="border-blue-500"
            />
            <StatCard
              icon={FiFileText}
              title="Total de Moradores"
              value={stats.total_moradores || 0}
              color="border-green-500"
            />
          </>
        ) : (
          <>
            <StatCard
              icon={FiDollarSign}
              title="Pagamentos Pendentes"
              value={stats.pagamentos_pendentes}
              color="border-red-500"
            />
            <StatCard
              icon={FiCalendar}
              title="Minhas Reservas"
              value={stats.reservas_pendentes}
              color="border-yellow-500"
            />
            <StatCard
              icon={FiMessageSquare}
              title="Tickets Abertos"
              value={stats.tickets_abertos}
              color="border-blue-500"
            />
            <StatCard
              icon={FiFileText}
              title="Comunicados não Lidos"
              value={stats.comunicados_nao_lidos}
              color="border-green-500"
            />
          </>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Ações Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition text-blue-600 font-semibold">
            📄 Ver Comunicados
          </button>
          <button className="p-4 bg-green-50 hover:bg-green-100 rounded-lg transition text-green-600 font-semibold">
            💳 Enviar Comprovante
          </button>
          <button className="p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition text-purple-600 font-semibold">
            🏊 Reservar Área
          </button>
          <button className="p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition text-orange-600 font-semibold">
            🎤 Participar de Votação
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
