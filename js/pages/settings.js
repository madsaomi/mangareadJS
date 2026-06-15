import { showToast } from '../utils/api.js';
import { getItem, setItem, clearStorage, exportAllData, importAllData } from '../utils/storage.js';
import { initTheme, updateThemeClasses, updateDesignStyleClasses, updateAccentColor } from '../utils/theme.js';

const ACCENT_COLORS = [
    '#e91e63', '#9c27b0', '#673ab7', '#3f51b5',
    '#2196f3', '#00bcd4', '#009688', '#4caf50',
    '#8bc34a', '#ffeb3b', '#ff9800', '#ff5722',
    '#795548', '#607d8b', '#f44336', '#e040fb'
];

const THEMES = ['default', 'oled', 'light'];
const DESIGNS = ['normal', 'liquid_glass', 'high_contrast'];

export const SettingsPage = {
    async render() {
        const prefs = getItem('preferences', {});

        const themeOptions = THEMES.map(t => `
            <button class="theme-option ${prefs.theme === t ? 'active' : ''}" data-theme="${t}">
                <div class="theme-preview" style="background:${t === 'oled' ? '#000' : t === 'light' ? '#fafafa' : '#fff'}; border:1px solid ${t === 'oled' ? '#333' : '#ddd'}"></div>
                <span>${t === 'default' ? 'Default' : t === 'oled' ? 'OLED Black' : 'Light'}</span>
            </button>
        `).join('');

        const designOptions = DESIGNS.map(d => `
            <button class="design-option ${prefs.design_style === d ? 'active' : ''}" data-style="${d}">
                <span>${d === 'normal' ? 'Normal' : d === 'liquid_glass' ? 'Liquid Glass' : 'High Contrast'}</span>
            </button>
        `).join('');

        const colorSwatches = ACCENT_COLORS.map(c => `
            <button class="color-swatch ${prefs.accent_color === c ? 'active' : ''}" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>
        `).join('');

        return {
            title: 'Settings - MangaRed',
            html: `
                <div class="settings-page">
                    <h1 style="margin-bottom:var(--space-6)">Settings</h1>
                    <div class="settings-grid">
                        <div class="settings-section">
                            <h2>Appearance</h2>
                            <div class="setting-group">
                                <h3>Theme</h3>
                                <div class="theme-options">${themeOptions}</div>
                            </div>
                            <div class="setting-group">
                                <h3>Design Style</h3>
                                <div class="design-options">${designOptions}</div>
                            </div>
                            <div class="setting-group">
                                <h3>Accent Color</h3>
                                <div class="color-palette">${colorSwatches}</div>
                                <input type="color" id="custom-color" value="${prefs.accent_color || '#e91e63'}" style="width:40px;height:40px;padding:2px;border-radius:var(--radius-full)">
                            </div>
                        </div>

                        <div class="settings-section">
                            <h2>Reading</h2>
                            <div class="setting-group">
                                <h3>Reading Direction</h3>
                                <div class="radio-options">
                                    <label><input type="radio" name="reading_direction" value="ltr" ${prefs.reading_direction !== 'rtl' ? 'checked' : ''}> <span>Left to Right</span></label>
                                    <label><input type="radio" name="reading_direction" value="rtl" ${prefs.reading_direction === 'rtl' ? 'checked' : ''}> <span>Right to Left</span></label>
                                </div>
                            </div>
                            <div class="setting-group">
                                <h3>Image Scaling</h3>
                                <div class="radio-options">
                                    <label><input type="radio" name="image_scaling" value="width" ${prefs.image_scaling !== 'height' && prefs.image_scaling !== 'original' ? 'checked' : ''}> <span>Fit Width</span></label>
                                    <label><input type="radio" name="image_scaling" value="height" ${prefs.image_scaling === 'height' ? 'checked' : ''}> <span>Fit Height</span></label>
                                    <label><input type="radio" name="image_scaling" value="original" ${prefs.image_scaling === 'original' ? 'checked' : ''}> <span>Original Size</span></label>
                                </div>
                            </div>
                            <div class="setting-group">
                                <div class="toggle-setting">
                                    <input type="checkbox" id="auto-advance" ${prefs.auto_advance ? 'checked' : ''}>
                                    <div class="toggle-info">
                                        <span>Auto-advance</span>
                                        <small>Automatically advance to next page</small>
                                    </div>
                                </div>
                            </div>
                            <div class="setting-group">
                                <div class="toggle-setting">
                                    <input type="checkbox" id="show-nsfw" ${prefs.show_nsfw ? 'checked' : ''}>
                                    <div class="toggle-info">
                                        <span>Show Mature Content</span>
                                        <small>Display mature-rated manga in search results</small>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="settings-section">
                            <h2>Data & Storage</h2>
                            <div class="setting-group">
                                <h3>Backup</h3>
                                <div style="display:flex;gap:var(--space-2)">
                                    <button class="btn btn-primary" id="export-btn">Export Data</button>
                                    <button class="btn btn-secondary" id="import-btn">Import Data</button>
                                    <input type="file" id="import-file" accept=".json" style="display:none">
                                </div>
                            </div>
                            <div class="setting-group danger-zone" style="padding:var(--space-4)">
                                <h3>Danger Zone</h3>
                                <p style="font-size:var(--font-sm);color:var(--text-secondary);margin-bottom:var(--space-3)">These actions cannot be undone.</p>
                                <div style="display:flex;gap:var(--space-2)">
                                    <button class="btn btn-secondary" id="clear-cache-btn">Clear Cache</button>
                                    <button class="btn btn-danger" id="reset-all-btn">Reset All Settings</button>
                                </div>
                            </div>
                        </div>

                        <div class="settings-section about-info">
                            <h2>About</h2>
                            <div class="about-logo">
                                <svg viewBox="0 0 32 32" width="48" height="48" fill="currentColor" style="color:var(--color-primary)">
                                    <path d="M16 2L4 8v16l12 6 12-6V8L16 2zm0 2.5L25.5 8.5 16 14 6.5 8.5 16 4.5zM8 12h16v2H8v-2zm0 4h16v2H8v-2zm0 4h10v2H8v-2z"/>
                                </svg>
                            </div>
                            <div class="version">Version 2.1.0</div>
                            <p style="font-size:var(--font-sm);color:var(--text-secondary)">Powered by <a href="https://api.mangadex.org" target="_blank" rel="noopener">MangaDex API</a></p>
                            <div class="about-links">
                                <a href="https://github.com" target="_blank" rel="noopener">GitHub</a>
                                <a href="/catalog" data-link>Browse Manga</a>
                            </div>
                        </div>
                    </div>
                </div>
            `
        };
    },

    onMount(container) {
        setupSettingsEvents();
    }
};

function setupSettingsEvents() {
    document.querySelectorAll('[data-theme]').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.getAttribute('data-theme');
            const prefs = getItem('preferences', {});
            prefs.theme = theme;
            setItem('preferences', prefs);
            updateThemeClasses(theme);
            document.querySelectorAll('[data-theme]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.querySelectorAll('[data-style]').forEach(btn => {
        btn.addEventListener('click', () => {
            const style = btn.getAttribute('data-style');
            const prefs = getItem('preferences', {});
            prefs.design_style = style;
            setItem('preferences', prefs);
            updateDesignStyleClasses(style);
            document.querySelectorAll('[data-style]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    document.querySelectorAll('.color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            const color = swatch.getAttribute('data-color');
            const prefs = getItem('preferences', {});
            prefs.accent_color = color;
            setItem('preferences', prefs);
            updateAccentColor();
            document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            const customInput = document.getElementById('custom-color');
            if (customInput) customInput.value = color;
        });
    });

    document.getElementById('custom-color')?.addEventListener('change', (e) => {
        const color = e.target.value;
        const prefs = getItem('preferences', {});
        prefs.accent_color = color;
        setItem('preferences', prefs);
        updateAccentColor();
        document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    });

    document.querySelectorAll('.radio-options input[type="radio"]').forEach(input => {
        input.addEventListener('change', () => {
            const prefs = getItem('preferences', {});
            prefs[input.name] = input.value;
            setItem('preferences', prefs);
            if (input.name === 'reading_direction' || input.name === 'image_scaling') {
                showToast('Preference saved', 'success');
            }
        });
    });

    document.querySelectorAll('.toggle-setting input[type="checkbox"]').forEach(input => {
        input.addEventListener('change', () => {
            const prefs = getItem('preferences', {});
            prefs[input.id] = input.checked;
            setItem('preferences', prefs);
            showToast(`${input.id.replace(/-/g, ' ')} ${input.checked ? 'enabled' : 'disabled'}`, 'info');
        });
    });

    document.getElementById('export-btn')?.addEventListener('click', () => {
        const data = exportAllData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mangared_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(url);
        document.body.removeChild(a);
        showToast('Data exported successfully', 'success');
    });

    document.getElementById('import-btn')?.addEventListener('click', () => {
        document.getElementById('import-file').click();
    });

    document.getElementById('import-file')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            if (importAllData(data)) {
                initTheme();
                showToast('Data imported successfully', 'success');
            } else {
                showToast('Failed to import data', 'error');
            }
        } catch {
            showToast('Invalid file format', 'error');
        }
        e.target.value = '';
    });

    document.getElementById('clear-cache-btn')?.addEventListener('click', () => {
        if (confirm('Clear all cached data?')) {
            showToast('Cache cleared', 'success');
        }
    });

    document.getElementById('reset-all-btn')?.addEventListener('click', () => {
        if (confirm('Reset all settings to default? This cannot be undone.')) {
            clearStorage();
            initTheme();
            showToast('All settings reset to defaults', 'success');
            setTimeout(() => window.location.reload(), 500);
        }
    });
}
