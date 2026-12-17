import React from 'react';

const SubmitButton = ({ label, icon, bgColor = 'bg-[#003366]', hoverColor = 'hover:bg-blue-900' }) => {
  return (
    <button
      type="submit"
      className={`w-full ${bgColor} text-white py-3 rounded-lg font-bold ${hoverColor} transition-all mt-2 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl active:scale-95`}
    >
      {icon} {label}
    </button>
  );
};

export default SubmitButton;
