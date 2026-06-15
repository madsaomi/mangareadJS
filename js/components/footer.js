export function renderFooter() {
    document.getElementById('footer').innerHTML = `
        <div class="footer-content">
            <div class="footer-brand">
                <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor">
                    <path d="M16 2L4 8v16l12 6 12-6V8L16 2zm0 2.5L25.5 8.5 16 14 6.5 8.5 16 4.5zM8 12h16v2H8v-2zm0 4h16v2H8v-2zm0 4h10v2H8v-2z"/>
                </svg>
                <span>MangaRed</span>
            </div>
            <nav class="footer-links" aria-label="Footer navigation">
                <a href="/" data-link>Home</a>
                <a href="/catalog" data-link>Catalog</a>
                <a href="/library" data-link>Library</a>
                <a href="/settings" data-link>Settings</a>
            </nav>
            <div class="footer-info">
                <p>Powered by <a href="https://api.mangadex.org" target="_blank" rel="noopener">MangaDex API</a></p>
                <p>Version 2.1.0 &middot; PWA Enabled</p>
            </div>
        </div>
    `;
}
