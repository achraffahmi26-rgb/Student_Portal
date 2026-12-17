import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

const AlertMessage = ({ type, message }) => {
  if (!message) return null;

  const isError = type === 'error';
  const styles = isError
    ? 'bg-red-50 border-l-4 border-red-500 text-red-700'
    : 'bg-green-50 border-l-4 border-green-500 text-green-700';
  const Icon = isError ? AlertCircle : CheckCircle;

  return (
    <div className={`mb-6 p-4 ${styles} flex items-center gap-2 rounded-r-lg shadow-sm`}>
      <Icon size={20} /> {message}
    </div>
  );
};

export default AlertMessage;
