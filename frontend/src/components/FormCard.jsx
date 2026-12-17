import React from 'react';

const FormCard = ({ title, icon, children, maxWidth = '' }) => {
  return (
    <div className={`bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-inner ${maxWidth}`}>
      {title && (
        <h3 className="text-lg font-bold text-[#003366] mb-6 flex items-center gap-2 border-b border-gray-200 pb-3">
          {icon} {title}
        </h3>
      )}
      {children}
    </div>
  );
};

export default FormCard;
