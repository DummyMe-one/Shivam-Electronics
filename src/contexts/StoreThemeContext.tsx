import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type StoreTheme = 'light' | 'dark';

interface StoreThemeContextValue {
  theme: StoreTheme;
  toggleTheme: () => void;
}

const StoreThemeContext = createContext<StoreThemeContextValue | undefined>(undefined);
const THEME_STORAGE_KEY = 'shivam-store-theme';

function readStoredTheme(): StoreTheme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch (error) {
    console.error('Unable to read the storefront theme preference.', error);
    return 'light';
  }
}

export function StoreThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<StoreTheme>(readStoredTheme);
  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error('Unable to save the storefront theme preference.', error);
    }
  }, [theme]);

  const value = useMemo(() => ({
    theme,
    toggleTheme: () => setTheme((current) => current === 'light' ? 'dark' : 'light'),
  }), [theme]);

  return <StoreThemeContext.Provider value={value}>{children}</StoreThemeContext.Provider>;
}

export function useStoreTheme() {
  const context = useContext(StoreThemeContext);
  if (!context) throw new Error('useStoreTheme must be used within StoreThemeProvider');
  return context;
}
