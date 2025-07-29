export type Theme = 'light' | 'dark' | 'system';

export const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  
  switch (theme) {
    case 'light':
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      break;
    case 'dark':
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      break;
    case 'system':
      // Remove explicit theme setting to use system preference
      localStorage.removeItem('theme');
      // Check system preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      break;
  }
};

export const getInitialTheme = (): Theme => {
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') {
    return stored as Theme;
  }
  return 'system';
};

export const initializeTheme = () => {
  const theme = getInitialTheme();
  applyTheme(theme);
  
  // Listen for system theme changes when using system theme
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemThemeChange = () => {
    const currentTheme = getInitialTheme();
    if (currentTheme === 'system') {
      applyTheme('system');
    }
  };
  
  mediaQuery.addEventListener('change', handleSystemThemeChange);
  
  return theme;
};
