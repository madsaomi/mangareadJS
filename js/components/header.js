const NAV_ITEMS = [
    { label: 'Home', path: '/' },
    { label: 'Catalog', path: '/catalog' },
    { label: 'Library', path: '/library' },
    { label: 'Random', path: '/random' },
    { label: 'Settings', path: '/settings' },
];

function getSafeModeState() {
    try {
        const prefs = JSON.parse(localStorage.getItem('mangared_data') || '{}')?.preferences;
        return !prefs?.show_nsfw;
    } catch { return true; }
}

export function renderHeader() {
    const path = window.location.pathname;
    const header = document.getElementById('header');
    const safeModeOn = getSafeModeState();

    header.innerHTML = `
        <div class="header-left">
            <button class="menu-toggle" id="menu-toggle" aria-label="Toggle menu" aria-expanded="false">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
            </button>
            <a href="/" class="logo" data-link aria-label="MangaRed Home">
                <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor">
                    <path d="M16 2L4 8v16l12 6 12-6V8L16 2zm0 2.5L25.5 8.5 16 14 6.5 8.5 16 4.5zM8 12h16v2H8v-2zm0 4h16v2H8v-2zm0 4h10v2H8v-2z"/>
                </svg>
                <span>MangaRed</span>
            </a>
        </div>

        <nav class="header-nav" id="header-nav" role="navigation" aria-label="Main navigation">
            ${NAV_ITEMS.map(item => `
                <a href="${item.path}" class="nav-link ${path === item.path || (item.path !== '/' && path.startsWith(item.path)) ? 'active' : ''}" data-link>
                    ${item.label}
                </a>
            `).join('')}
        </nav>

        <div class="header-right">
            <div class="search-container">
                <button class="search-toggle" id="search-toggle" aria-label="Search" aria-expanded="false">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                </button>
                <form class="search-form" id="search-form" action="/search" method="get" role="search">
                    <label for="search-input" class="sr-only">Search manga</label>
                    <input type="search" id="search-input" name="q" placeholder="Search manga..." autocomplete="off" aria-label="Search manga">
                </form>
            </div>

            <div class="header-actions">
                <button class="icon-btn" id="theme-toggle" aria-label="Toggle theme" title="Theme">
                    <svg class="icon-sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="5"></circle>
                        <line x1="12" y1="1" x2="12" y2="3"></line>
                        <line x1="12" y1="21" x2="12" y2="23"></line>
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                        <line x1="1" y1="12" x2="3" y2="12"></line>
                        <line x1="21" y1="12" x2="23" y2="12"></line>
                        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                    </svg>
                    <svg class="icon-moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                    </svg>
                </button>
                <button class="icon-btn ${safeModeOn ? 'active' : ''}" id="safe-mode-toggle" aria-label="Safe mode" title="Safe Mode" aria-pressed="${safeModeOn}">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;

    const mobileNav = document.getElementById('mobile-nav');
    mobileNav.innerHTML = `
        <div class="mobile-nav-header">
            <span>Menu</span>
            <button class="close-btn" id="mobile-nav-close" aria-label="Close menu">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
        ${NAV_ITEMS.map(item => `
            <a href="${item.path}" class="mobile-nav-link" data-link>${item.label}</a>
        `).join('')}
        <div class="mobile-nav-divider"></div>
        <button class="mobile-nav-link" id="mobile-theme-toggle">Toggle Theme</button>
        <button class="mobile-nav-link" id="mobile-safe-mode">Safe Mode</button>
    `;
}
