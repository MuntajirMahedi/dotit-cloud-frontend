/**
 * ThemeToggle - Professional Light/Dark Mode Toggle Button
 * 
 * Sun/Moon icon toggle with smooth animations and tooltips.
 */

import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import './ThemeToggle.scss';

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
            <div className="theme-toggle-icon">
                {theme === 'light' ? (
                    <Moon size={18} className="icon-moon" />
                ) : (
                    <Sun size={18} className="icon-sun" />
                )}
            </div>
        </button>
    );
}

export default ThemeToggle;
