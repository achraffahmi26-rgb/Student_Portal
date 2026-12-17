import React from 'react';

const LoadingSpinner = () => (
  <div className="text-center py-20">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#003366] mx-auto"></div>
    <p className="text-gray-500 mt-4">Chargement en cours...</p>
  </div>
);

export default LoadingSpinner;
