import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const glassMode = false;

  useEffect(() => {
    document.body.classList.remove('glass-theme');
  }, []);

  const toggleGlassMode = () => {};

  return (
    <ThemeContext.Provider value={{ glassMode, toggleGlassMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
