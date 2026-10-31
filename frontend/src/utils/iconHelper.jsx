import React from 'react';

/**
 * Returns either a Font Awesome icon element or a fallback emoji span.
 * @param {string} iconStr 
 * @param {string} className 
 */
export const getCategoryIcon = (iconStr, className = "") => {
  if (!iconStr) return null;
  if (iconStr.startsWith('fa-')) {
    return <i className={`${iconStr} ${className}`}></i>;
  }
  return <span className={className}>{iconStr}</span>;
};

/**
 * Returns a fallback emoji character for HTML select options.
 * @param {string} iconStr 
 */
export const getCategoryEmojiFallback = (iconStr) => {
  if (!iconStr) return '';
  if (!iconStr.startsWith('fa-')) return iconStr;

  const mapping = {
    'fa-wrench': '🔧',
    'fa-bolt': '⚡',
    'fa-hammer': '🔨',
    'fa-trowel-bricks': '🧱',
    'fa-paint-roller': '🎨',
    'fa-snowflake': '❄️',
    'fa-key': '🔑',
    'fa-seedling': '🌱'
  };

  const key = Object.keys(mapping).find(k => iconStr.includes(k));
  return key ? mapping[key] : '🛠️';
};
