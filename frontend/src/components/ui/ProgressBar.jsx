import React from 'react';

const ProgressBar = ({ value, max = 100, className = '', bg = 'bordeaux', height = '2', size = 'full' }) => {
  const percent = Math.max(0, Math.min(100, ((value || 0) / Math.max(max, 1)) * 100));
  const widthClass = percent >= 50 ? 'w-1/2' : percent >= 25 ? 'w-1/4' : 'w-1/10';
  const heightRem = height === '2' ? '0.5' : height === '4' ? '1' : height;

  // Classes de couleur selon la valeur
  const colorClass = percent >= 75 ? 'bg-bordeaux' : percent >= 50 ? 'bg-navy' : 'bg-vert';

  return (
    <div className={`relative rounded-full overflow-hidden ${className}`}>
      <div
        className={`absolute inset-0 ${widthClass} ${colorClass} transition-all duration-500 ease-out rounded-full`}
        style={{ width: `${percent}%` }}
      />
      {size === 'text' && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium text-navy/60">
          {Math.round(percent)}%
        </span>
      )}
    </div>
  );
};

export default ProgressBar;