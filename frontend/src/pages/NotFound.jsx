import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-800">404</h1>
        <p className="text-2xl text-gray-600 mt-4">Página não encontrada</p>
        <p className="text-gray-500 mt-2">A página que você está procurando não existe.</p>
        
        <Link
          to="/dashboard"
          className="mt-6 inline-block bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-6 rounded-lg transition-colors"
        >
          Voltar para Dashboard
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
