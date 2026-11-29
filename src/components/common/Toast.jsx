import React from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;

  const icons = {
    success: <CheckCircle size={18} className="text-emerald-400" />,
    error: <AlertCircle size={18} className="text-rose-400" />,
    info: <Info size={18} className="text-cyan-400" />
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-3 px-4 py-3 rounded-2xl bg-card border border-border-subtle shadow-2xl animate-in slide-in-from-bottom-5 duration-300">
      {icons[type]}
      <span className="text-xs font-semibold text-white">{message}</span>
      <button 
        onClick={onClose} 
        className="text-text-muted hover:text-white transition-colors ml-2"
      >
        <X size={14} />
      </button>
    </div>
  );
}
