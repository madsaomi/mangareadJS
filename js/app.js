import { Router } from './router.js';
import { initTheme, getTheme, setTheme, getAccentColor } from './utils/theme.js';
import { getItem, setItem, addToCollection, removeFromCollection, getCollections } from './utils/storage.js';
import { showToast } from './utils/api.js';

const state = {
    readingProgress: getItem('reading_progress', {}),
    collections: getItem('collections', { reading: [], plan_to_read: [], completed: [], dropped: [] }),
    preferences: getItem('preferences', {})
};

window.__APP__ = { state, router: Router };

function init() {
    initTheme();

    Router.init();

    setupGlobalListeners();

    registerSW();

    initBackToTop();

    console.log('MangaRed JS app initialized');
}

function setupGlobalListeners() {
    document.addEventListener('click', (e) => {
        const searchToggle = e.target.closest('#search-toggle');
        if (searchToggle) {
            const form = document.getElementById('search-form');
            const input = document.getElementById('search-input');
            form.classList.toggle('active');
            if (form.classList.contains('active')) input?.focus();
            return;
        }

        const menuToggle = e.target.closest('#menu-toggle');
        if (menuToggle) {
            const mobileNav = document.getElementById('mobile-nav');
            const overlay = document.getElementById('mobile-nav-overlay');
            mobileNav?.classList.toggle('active');
            overlay?.classList.toggle('active');
            menuToggle.setAttribute('aria-expanded', mobileNav?.classList.contains('active'));
            return;
        }

        const mobileNavClose = e.target.closest('#mobile-nav-close');
        if (mobileNavClose) {
            closeMobileNav();
            return;
        }

        if (e.target.closest('#mobile-nav-overlay')) {
            closeMobileNav();
            return;
        }

        const themeToggle = e.target.closest('#theme-toggle');
        if (themeToggle) {
            const current = getTheme();
            const next = current === 'default' ? 'oled' : current === 'oled' ? 'light' : 'default';
            setTheme(next);
            showToast(`Theme: ${next}`, 'info');
            return;
        }

        const safeModeToggle = e.target.closest('#safe-mode-toggle');
        if (safeModeToggle) {
            toggleSafeMode();
            return;
        }

        const sidebarToggle = e.target.closest('#sidebar-toggle, #sidebar-toggle-lib');
        if (sidebarToggle) {
            const sidebar = document.getElementById('genre-sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            sidebar?.classList.toggle('active');
            overlay?.classList.toggle('active');
            return;
        }

        if (e.target.closest('#sidebar-overlay')) {
            document.getElementById('genre-sidebar')?.classList.remove('active');
            e.target.closest('#sidebar-overlay')?.classList.remove('active');
            return;
        }

        const addBtn = e.target.closest('.add-to-library');
        if (addBtn) {
            e.preventDefault();
            const mangaId = addBtn.getAttribute('data-manga-id');
            if (!mangaId) return;
            const inLibrary = Object.values(getCollections()).some(arr => arr.includes(mangaId));
            if (inLibrary) return;
            addToCollection(mangaId, 'reading');
            addBtn.querySelector('svg')?.setAttribute('fill', 'currentColor');
            addBtn.setAttribute('aria-label', 'In library');
            addBtn.setAttribute('title', 'In library');
            showToast('Added to library', 'success', 5000, {
                label: 'Undo',
                onClick: () => {
                    removeFromCollection('reading', mangaId);
                    addBtn.querySelector('svg')?.setAttribute('fill', 'none');
                    addBtn.setAttribute('aria-label', 'Add to library');
                    addBtn.setAttribute('title', 'Add to library');
                    showToast('Removed from library', 'info');
                }
            });
            return;
        }
    });

    document.getElementById('search-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('search-input')?.value.trim();
        if (query) Router.navigate(`/search?q=${encodeURIComponent(query)}`);
        else Router.navigate('/catalog');
        document.getElementById('search-form')?.classList.remove('active');
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.active').forEach(el => {
                if (el.id === 'search-form') el.classList.remove('active');
                if (el.id === 'mobile-nav') closeMobileNav();
                if (el.classList.contains('genre-sidebar')) el.classList.remove('active');
                if (el.classList.contains('reader-settings-panel')) el.classList.remove('active');
                if (el.classList.contains('chapter-list-panel')) el.classList.remove('active');
            });
        }
        if (e.key === '/' && !e.target.matches('input, textarea')) {
            e.preventDefault();
            document.getElementById('search-input')?.focus();
        }
    });

    document.getElementById('mobile-theme-toggle')?.addEventListener('click', () => {
        const current = getTheme();
        const next = current === 'default' ? 'oled' : current === 'oled' ? 'light' : 'default';
        setTheme(next);
        closeMobileNav();
    });

    document.getElementById('mobile-safe-mode')?.addEventListener('click', () => {
        toggleSafeMode();
        closeMobileNav();
    });
}

function toggleSafeMode() {
    const toggle = document.getElementById('safe-mode-toggle');
    if (!toggle) return;
    const isPressed = toggle.getAttribute('aria-pressed') === 'true';
    toggle.setAttribute('aria-pressed', String(!isPressed));
    toggle.classList.toggle('active');
    const prefs = getItem('preferences', {});
    prefs.show_nsfw = isPressed;
    setItem('preferences', prefs);
    showToast(isPressed ? 'Safe mode on' : 'Safe mode off', 'info');
}

function closeMobileNav() {
    document.getElementById('mobile-nav')?.classList.remove('active');
    document.getElementById('mobile-nav-overlay')?.classList.remove('active');
    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
}

function registerSW() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered:', reg))
            .catch(err => console.log('SW registration failed:', err));
    }

    let deferredPrompt;
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const dismissed = getItem('pwa_dismissed');
        if (dismissed) return;
        const banner = document.getElementById('pwa-install-banner');
        if (banner) banner.classList.add('active');
    });

    document.getElementById('pwa-install-btn')?.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const result = await deferredPrompt.userChoice;
        if (result.outcome === 'accepted') {
            document.getElementById('pwa-install-banner')?.classList.remove('active');
        }
        deferredPrompt = null;
    });

    document.getElementById('pwa-dismiss-btn')?.addEventListener('click', () => {
        document.getElementById('pwa-install-banner')?.classList.remove('active');
        setItem('pwa_dismissed', true);
    });
}

function initBackToTop() {
    const btn = document.getElementById('back-to-top');
    if (!btn) return;

    let ticking = false;
    const onScroll = () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                btn.classList.toggle('visible', window.scrollY > 600);
                ticking = false;
            });
            ticking = true;
        }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
