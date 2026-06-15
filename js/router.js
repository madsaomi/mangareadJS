import { showLoading, getRandomManga, showProgress, hideProgress } from './utils/api.js';
import { renderHeader } from './components/header.js';
import { renderFooter } from './components/footer.js';

import { HomePage } from './pages/home.js';
import { CatalogPage } from './pages/catalog.js';
import { MangaDetailPage } from './pages/manga-detail.js';
import { ReaderPage } from './pages/reader.js';
import { LibraryPage } from './pages/library.js';
import { SettingsPage } from './pages/settings.js';

const routes = [
    { pattern: '/', page: HomePage },
    { pattern: '/catalog', page: CatalogPage },
    { pattern: '/search', page: CatalogPage },
    { pattern: '/manga/:id', page: MangaDetailPage },
    { pattern: '/read/:id', page: ReaderPage },
    { pattern: '/library', page: LibraryPage },
    { pattern: '/settings', page: SettingsPage },
    { pattern: '/random', page: null, handler: true },
];

let renderId = 0;

function matchRoute(path) {
    for (const route of routes) {
        const parts = route.pattern.split('/');
        const pathParts = path.split('/');
        if (parts.length !== pathParts.length) continue;
        const params = {};
        let match = true;
        for (let i = 0; i < parts.length; i++) {
            if (parts[i].startsWith(':')) {
                params[parts[i].slice(1)] = pathParts[i];
            } else if (parts[i] !== pathParts[i]) {
                match = false;
                break;
            }
        }
        if (match) return { page: route.page, params, handler: route.handler || null };
    }
    return null;
}

function getQueryParams() {
    const params = {};
    new URLSearchParams(window.location.search).forEach((v, k) => {
        params[k] = v;
    });
    return params;
}

let currentPage = null;

    async function renderPage(fullPath) {
    const id = ++renderId;
    showLoading(true);
    showProgress();

    const path = fullPath.split('?')[0];
    const match = matchRoute(path);
    if (!match) {
        document.getElementById('main-content').innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.4">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <h2>404 — Page not found</h2>
                <p style="margin-bottom:var(--space-4)">This page doesn't exist or has been removed.</p>
                <div style="display:flex;gap:var(--space-2);justify-content:center">
                    <a href="/" class="btn btn-primary" data-link>Go Home</a>
                    <a href="/catalog" class="btn btn-secondary" data-link>Browse Catalog</a>
                </div>
            </div>`;
        showLoading(false);
        hideProgress();
        return;
    }

    const main = document.getElementById('main-content');

    if (match.handler) {
        showLoading(false);
        if (match.handler === 'random') {
            try {
                const manga = await getRandomManga();
                if (renderId !== id) return;
                if (manga?.id) Router.navigate(`/manga/${manga.id}`);
            } catch { Router.navigate('/catalog'); }
        }
        return;
    }

    try {
        const page = match.page;
        const query = getQueryParams();
        const result = await page.render({ ...match.params, ...query });
        if (renderId !== id) { showLoading(false); hideProgress(); return; }

        main.innerHTML = result.html;
        main.classList.remove('page-transitioning');
        void main.offsetHeight;
        main.classList.add('page-transitioning');

        document.title = result.title || 'MangaRed';

        document.body.classList.toggle('reader-active', page === ReaderPage);

        if (page.onMount) page.onMount(main, { ...match.params, ...query });

        currentPage = page;
    } catch (err) {
        console.error('Render error:', err);
        if (renderId !== id) { showLoading(false); hideProgress(); return; }
        main.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.4">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
                <h2>Something went wrong</h2>
                <p style="margin-bottom:var(--space-4)">${err.message}</p>
                <a href="/" class="btn btn-primary" data-link>Go Home</a>
            </div>`;
    }

    showLoading(false);
    hideProgress();
}

export const Router = {
    init() {
        renderHeader();
        renderFooter();

        renderPage(window.location.pathname + window.location.search);

        window.addEventListener('popstate', () => {
            renderPage(window.location.pathname + window.location.search);
        });

        document.addEventListener('click', (e) => {
            const link = e.target.closest('[data-link]');
            if (link) {
                e.preventDefault();
                const href = link.getAttribute('href') || link.getAttribute('data-link') || '/';
                Router.navigate(href);
            }
        });
    },

    navigate(url) {
        const path = url.startsWith('/') ? url : '/' + url;
        history.pushState(null, '', path);
        renderPage(path);
    },

    refresh() {
        renderPage(window.location.pathname + window.location.search);
    }
};
