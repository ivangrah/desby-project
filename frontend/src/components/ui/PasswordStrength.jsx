import React from 'react';

const getWidthClass = (score) => {
  const pct = Math.round((score / 5) * 100);
  if (pct >= 100) return 'w-full';
  if (pct >= 80) return 'w-4/5';
  if (pct >= 60) return 'w-3/5';
  if (pct >= 40) return 'w-2/5';
  if (pct >= 20) return 'w-1/5';
  return 'w-1/10';
};

const getColorClass = (score) => {
  if (score <= 2) return 'bg-red-500';
  if (score <= 3) return 'bg-yellow-600';
  return 'bg-green-600';
};

const PasswordStrength = ({ score = 0, color }) => {
  const widthClass = getWidthClass(score);
  const colorClass = getColorClass(score);
  return (
    <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
      <div className={`h-full ${widthClass} transition-all duration-500 ${colorClass}`} aria-hidden />
    </div>
  );
};

export default PasswordStrength;