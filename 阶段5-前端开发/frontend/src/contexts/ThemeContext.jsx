import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const THEME_STORAGE_KEY = 'tcm_theme_mode';

const ThemeContext = createContext({
    theme: 'light',
    isDark: false,
    setTheme: () => {},
    toggleTheme: () => {}
});

const applyThemeToDocument = (theme) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    root.classList.toggle('dark', theme === 'dark');
};

const getInitialTheme = () => {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return saved;
        if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
    } catch {
        // ignore storage/matchMedia access issues
    }
    return 'light';
};

export const ThemeProvider = ({ children }) => {
    const [theme, setThemeState] = useState(getInitialTheme);

    useEffect(() => {
        applyThemeToDocument(theme);
    }, [theme]);

    // 若用户未手动锁死主题，随系统深浅色切换自动响应
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (e) => {
            try {
                if (!localStorage.getItem(THEME_STORAGE_KEY)) {
                    setThemeState(e.matches ? 'dark' : 'light');
                }
            } catch {
                // ignore
            }
        };
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, []);

    const setTheme = useCallback((next) => {
        const resolved = next === 'dark' ? 'dark' : 'light';
        setThemeState(resolved);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, resolved);
        } catch {
            // ignore
        }
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    }, [theme, setTheme]);

    return (
        <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', setTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
export default ThemeContext;
