import React from 'react';

const StatCard = ({ title, value, icon, accent = false, accentColor = 'orange' }) => {
  const accentStyles = {
    orange: {
      bg: 'bg-orange-50',
      iconBg: 'bg-orange-100',
      iconText: 'text-orange-600',
      valueText: 'text-orange-600',
      border: 'border-orange-100',
    },
    blue: {
      bg: 'bg-blue-50',
      iconBg: 'bg-blue-100',
      iconText: 'text-blue-600',
      valueText: 'text-[#003366]',
      border: 'border-blue-100',
    },
  };

  const style = accent ? accentStyles[accentColor] || accentStyles.orange : accentStyles.blue;

  return (
    <div className={`bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 border ${style.border}`}>
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-2xl ${style.iconBg} flex items-center justify-center ${style.iconText}`}>
          {icon}
        </div>
        {!accent && (
          <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </div>
        )}
      </div>
      <p className={`text-3xl font-extrabold ${style.valueText}`}>{value}</p>
      <p className="text-sm text-gray-500 mt-1 font-medium">{title}</p>
    </div>
  );
};

export default StatCard;
