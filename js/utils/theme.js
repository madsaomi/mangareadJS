import { getItem, setItem } from './storage.js';

export function getTheme() {
    return getItem('preferences')?.theme || 'default';
}

export function setTheme(theme) {
    const prefs = getItem('preferences', {});
    prefs.theme = theme;
    setItem('preferences', prefs);
    updateThemeClasses(theme);
    updateAccentColor();
}

export function getDesignStyle() {
    return getItem('preferences')?.design_style || 'normal';
}

export function setDesignStyle(style) {
    const prefs = getItem('preferences', {});
    prefs.design_style = style;
    setItem('preferences', prefs);
    updateDesignStyleClasses(style);
}

export function getAccentColor() {
    return getItem('preferences')?.accent_color || '#e91e63';
}

export function setAccentColor(color) {
    const prefs = getItem('preferences', {});
    prefs.accent_color = color;
    setItem('preferences', prefs);
    updateAccentColor();
}

export function updateThemeClasses(theme) {
    const html = document.documentElement;
    html.removeAttribute('data-theme');
    if (theme !== 'default') html.setAttribute('data-theme', theme);
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
        if (theme === 'oled') metaThemeColor.content = '#000000';
        else if (theme === 'light') metaThemeColor.content = '#ffffff';
        else metaThemeColor.content = getAccentColor();
    }
}

export function updateDesignStyleClasses(style) {
    const html = document.documentElement;
    html.removeAttribute('data-design');
    if (style !== 'normal') html.setAttribute('data-design', style);
}

export function updateAccentColor() {
    const html = document.documentElement;
    const color = getAccentColor();
    html.style.setProperty('--color-primary', color);
    html.style.setProperty('--color-primary-hover', adjustBrightness(color, -20));
    html.style.setProperty('--color-primary-light', adjustBrightness(color, 80));
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor && !['oled', 'light'].includes(getTheme())) {
        metaThemeColor.content = color;
    }
}

export function adjustBrightness(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255))
        .toString(16).slice(1);
}

export function initTheme() {
    const prefs = getItem('preferences');
    if (prefs) {
        if (prefs.theme) setTheme(prefs.theme);
        if (prefs.design_style) setDesignStyle(prefs.design_style);
        if (prefs.accent_color) setAccentColor(prefs.accent_color);
    }
}

export function setupThemeListeners() {
    document.addEventListener('change', (e) => {
        if (e.target.name === 'theme') { setTheme(e.target.value); }
        else if (e.target.name === 'design_style') { setDesignStyle(e.target.value); }
        else if (e.target.name === 'accent_color') { setAccentColor(e.target.value); }
    });

    document.addEventListener('click', (e) => {
        const themeBtn = e.target.closest('[data-theme]');
        if (themeBtn) {
            const theme = themeBtn.getAttribute('data-theme');
            setTheme(theme);
            document.querySelectorAll('[data-theme]').forEach(b => b.classList.remove('active'));
            themeBtn.classList.add('active');
            return;
        }
        const styleBtn = e.target.closest('[data-style]');
        if (styleBtn) {
            const style = styleBtn.getAttribute('data-style');
            setDesignStyle(style);
            document.querySelectorAll('[data-style]').forEach(b => b.classList.remove('active'));
            styleBtn.classList.add('active');
            return;
        }
        const swatch = e.target.closest('.color-swatch');
        if (swatch) {
            const color = swatch.getAttribute('data-color');
            setAccentColor(color);
            document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
        }
    });
}
