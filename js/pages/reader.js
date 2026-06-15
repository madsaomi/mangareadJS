import { getManga, getMangaChapters, getChapterImages, showToast, showLoading } from '../utils/api.js';
import { getMangaTitle } from '../utils/helpers.js';
import { updateReadingProgress, getReadingProgressForManga, getItem, setItem } from '../utils/storage.js';
import { renderReaderChapterList } from '../components/chapter-list.js';

const readerState = {
    pages: [],
    currentPage: 0,
    totalPages: 0,
    chapterId: '',
    mangaId: '',
    mangaTitle: '',
    chapterList: [],
    currentIndex: 0,
    prevChapter: null,
    nextChapter: null,
    direction: 'ltr',
    scaling: 'width',
    mode: 'single',
    fullscreen: false,
    autoScroll: false,
    autoScrollSpeed: 1000,
    autoScrollTimer: null,
    touchStartX: 0,
    touchEndX: 0,
    isScrolling: false,
    transitionTimer: null
};

export const ReaderPage = {
    async render(params) {
        const chapterId = params.id;
        if (!chapterId) {
            return { title: 'Error', html: '<div class="empty-state"><h2>Invalid chapter ID</h2></div>' };
        }

        showLoading(true);
        try {
            const chapterRes = await getChaptersData(chapterId);
            Object.assign(readerState, chapterRes);

            const prefs = getItem('preferences', {});
            readerState.direction = prefs.reading_direction || 'ltr';
            readerState.scaling = prefs.image_scaling || 'width';
            readerState.mode = prefs.reading_mode || 'single';
            readerState.autoScroll = prefs.auto_advance || false;
            readerState.autoScrollSpeed = prefs.auto_scroll_speed || 1000;
            readerState.brightness = prefs.brightness_overlay || 0;

            showLoading(false);

            // Apply saved brightness overlay
            const bVal = readerState.brightness || 0;
            setTimeout(() => {
                const slider = document.getElementById('brightness-overlay');
                const overlay = document.getElementById('reader-brightness-overlay');
                const valEl = document.getElementById('brightness-overlay-value');
                if (slider && overlay) {
                    slider.value = bVal;
                    if (valEl) valEl.textContent = `${bVal}%`;
                    if (bVal < 0) { overlay.style.background = '#000'; overlay.style.opacity = Math.abs(bVal) / 100; }
                    else if (bVal > 0) { overlay.style.background = '#fff'; overlay.style.opacity = bVal / 100; }
                }
            }, 0);

            const pageImages = readerState.pages.map((img, i) => `
                <div class="reader-page ${i === 0 ? 'active' : ''}" data-page="${i}">
                    <img src="${img}" alt="Page ${i + 1}" loading="${i === 0 ? 'eager' : 'lazy'}">
                </div>
            `).join('');

            const chapterListHtml = renderReaderChapterList(readerState.chapterList, chapterId, readerState.mangaId);

            return {
                title: `${readerState.mangaTitle} - Ch. ${getChapterNum(chapterId)} - MangaRed`,
                html: `
                    <div class="reader-page-wrapper">
                        <div class="reader-toolbar" id="reader-toolbar">
                            <div class="reader-toolbar-left">
                                <button class="icon-btn" id="reader-back" aria-label="Back to manga">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <line x1="19" y1="12" x2="5" y2="12"></line>
                                        <polyline points="12 19 5 12 12 5"></polyline>
                                    </svg>
                                </button>
                                <button class="icon-btn" id="reader-chapters" aria-label="Chapter list">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <line x1="8" y1="6" x2="21" y2="6"></line>
                                        <line x1="8" y1="12" x2="21" y2="12"></line>
                                        <line x1="8" y1="18" x2="21" y2="18"></line>
                                        <line x1="3" y1="6" x2="3.01" y2="6"></line>
                                        <line x1="3" y1="12" x2="3.01" y2="12"></line>
                                        <line x1="3" y1="18" x2="3.01" y2="18"></line>
                                    </svg>
                                </button>
                            </div>
                            <div class="reader-toolbar-center">
                                <span class="chapter-indicator" id="chapter-indicator">Chapter ${getChapterNum(chapterId)}</span>
                                <div class="page-nav">
                                    <button class="icon-btn" id="prev-page" aria-label="Previous page">
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="15 18 9 12 15 6"></polyline>
                                        </svg>
                                    </button>
                                    <input type="number" id="page-input" value="1" min="1" max="${readerState.totalPages}" aria-label="Page number">
                                    <span class="page-separator">/</span>
                                    <span id="total-pages">${readerState.totalPages}</span>
                                    <button class="icon-btn" id="next-page" aria-label="Next page">
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="9 18 15 12 9 6"></polyline>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                            <div class="reader-toolbar-right">
                                <button class="icon-btn" id="reader-fullscreen" aria-label="Fullscreen">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
                                    </svg>
                                </button>
                                <button class="icon-btn" id="reader-settings" aria-label="Reader settings">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <circle cx="12" cy="12" r="3"></circle>
                                        <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
                                    </svg>
                                </button>
                                <button class="icon-btn" id="reader-download" aria-label="Download chapter">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                        <polyline points="7 10 12 15 17 10"></polyline>
                                        <line x1="12" y1="15" x2="12" y2="3"></line>
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div class="reader-container${readerState.mode === 'strip' ? ' strip-mode' : ''}" id="reader-container" data-direction="${readerState.direction}" data-scaling="${readerState.scaling}" data-mode="${readerState.mode}">
                            <div class="reader-pages${readerState.mode === 'strip' ? ' strip-mode' : ''}" id="reader-pages">
                                ${pageImages}
                            </div>
                        </div>

                        <div class="reader-brightness-overlay" id="reader-brightness-overlay"></div>

                        <div class="reader-nav-overlay left" id="nav-left" aria-label="Previous page"></div>
                        <div class="reader-nav-overlay right" id="nav-right" aria-label="Next page"></div>

                        <div class="settings-overlay" id="settings-overlay"></div>
                        <div class="reader-settings-panel" id="reader-settings-panel">
                            <div class="settings-panel-content">
                                <div class="settings-panel-header">
                                    <h3>Reader Settings</h3>
                                    <button class="icon-btn" id="settings-close" aria-label="Close settings">
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </button>
                                </div>
                                <div class="reader-settings-section">
                                    <h4>Reading Direction</h4>
                                    <div class="setting-options">
                                        <button class="option-btn ${readerState.direction === 'ltr' ? 'active' : ''}" data-direction="ltr">LTR</button>
                                        <button class="option-btn ${readerState.direction === 'rtl' ? 'active' : ''}" data-direction="rtl">RTL</button>
                                    </div>
                                </div>
                                <div class="reader-settings-section">
                                    <h4>Mode</h4>
                                    <div class="setting-options">
                                        <button class="option-btn ${readerState.mode === 'single' ? 'active' : ''}" data-mode="single">Single Page</button>
                                        <button class="option-btn ${readerState.mode === 'strip' ? 'active' : ''}" data-mode="strip">Long Strip</button>
                                    </div>
                                </div>
                                <div class="reader-settings-section">
                                    <h4>Image Scaling</h4>
                                    <div class="setting-options">
                                        <button class="option-btn ${readerState.scaling === 'width' ? 'active' : ''}" data-scaling="width">Fit Width</button>
                                        <button class="option-btn ${readerState.scaling === 'height' ? 'active' : ''}" data-scaling="height">Fit Height</button>
                                        <button class="option-btn ${readerState.scaling === 'original' ? 'active' : ''}" data-scaling="original">Original</button>
                                    </div>
                                </div>
                                <div class="reader-settings-section">
                                    <h4>Display</h4>
                                    <div class="toggle-option">
                                        <input type="checkbox" id="auto-scroll" ${readerState.autoScroll ? 'checked' : ''}>
                                        <span class="toggle-slider"></span>
                                        <span>Auto-scroll</span>
                                    </div>
                                    <div class="auto-scroll-speed" id="auto-scroll-speed-group" style="${readerState.autoScroll ? '' : 'display:none'}">
                                        <label>Speed: <span id="scroll-speed-value">${readerState.autoScrollSpeed}ms</span></label>
                                        <input type="range" id="scroll-speed" min="500" max="5000" step="100" value="${readerState.autoScrollSpeed}">
                                    </div>
                                </div>
                                <div class="reader-settings-section">
                                    <h4>Brightness Overlay</h4>
                                    <div class="brightness-overlay-control">
                                        <input type="range" id="brightness-overlay" min="-100" max="50" value="0">
                                        <span id="brightness-overlay-value">0%</span>
                                    </div>
                                </div>
                                <div class="reader-settings-section filter-controls">
                                    <h4>Image Filters</h4>
                                    <label>Brightness: <span id="brightness-value">100%</span></label>
                                    <input type="range" id="brightness-filter" min="0" max="200" value="100">
                                    <label>Contrast: <span id="contrast-value">100%</span></label>
                                    <input type="range" id="contrast-filter" min="0" max="200" value="100">
                                    <label>Sepia: <span id="sepia-value">0%</span></label>
                                    <input type="range" id="sepia-filter" min="0" max="100" value="0">
                                    <button class="btn btn-secondary btn-sm" id="reset-filters" style="margin-top:8px">Reset Filters</button>
                                </div>
                            </div>
                        </div>

                        <div class="reader-shortcuts-hint" id="reader-shortcuts-hint">
                            <div class="shortcuts-content">
                                <div class="shortcuts-header">
                                    <h3>Keyboard Shortcuts</h3>
                                    <button class="icon-btn" id="shortcuts-close" aria-label="Close">
                                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </button>
                                </div>
                                <div class="shortcuts-grid">
                                    <div><kbd>←</kbd><span>Previous page</span></div>
                                    <div><kbd>→</kbd><span>Next page</span></div>
                                    <div><kbd>F</kbd><span>Fullscreen</span></div>
                                    <div><kbd>M</kbd><span>Toggle strip mode</span></div>
                                    <div><kbd>Home</kbd><span>First page</span></div>
                                    <div><kbd>End</kbd><span>Last page</span></div>
                                    <div><kbd>?</kbd><span>Toggle this help</span></div>
                                </div>
                            </div>
                        </div>

                        <div class="settings-overlay" id="chapter-list-overlay"></div>
                        <div class="chapter-list-panel" id="chapter-list-panel">
                            <div class="chapter-list-header">
                                <h3>Chapters</h3>
                                <button class="icon-btn" id="chapter-list-close" aria-label="Close chapter list">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                        <line x1="18" y1="6" x2="6" y2="18"></line>
                                        <line x1="6" y1="6" x2="18" y2="18"></line>
                                    </svg>
                                </button>
                            </div>
                            <div class="chapter-list-search">
                                <input type="search" id="chapter-search" placeholder="Search chapters..." aria-label="Search chapters">
                            </div>
                            <div class="chapter-list-content" id="chapter-list-content">
                                ${chapterListHtml}
                            </div>
                        </div>
                    </div>
                `
            };
        } catch (err) {
            showLoading(false);
            return { title: 'Error', html: `<div class="empty-state"><h2>Failed to load chapter</h2><p>${err.message}</p></div>` };
        }
    },

    onMount(container) {
        setupReaderEvents();
        loadReaderProgress();

        if (readerState.autoScroll) startAutoScroll();
    }
};

async function getChaptersData(chapterId) {
    const chapterRes = await fetch(`https://api.mangadex.org/chapter/${chapterId}?includes[]=manga`);
    if (!chapterRes.ok) throw new Error('Chapter not found');
    const chapterData = await chapterRes.json();
    const chapter = chapterData.data;
    const mangaId = chapter.relationships?.find(r => r.type === 'manga')?.id;
    if (!mangaId) throw new Error('Manga not found');

    const manga = await getManga(mangaId);
    const chaptersRes = await getMangaChapters(mangaId, { limit: 500 });
    const allChapters = chaptersRes.data || [];
    const sortedChapters = [...allChapters].sort((a, b) =>
        (parseFloat(b.attributes?.chapter) || 0) - (parseFloat(a.attributes?.chapter) || 0)
    );

    const imagesRes = await getChapterImages(chapterId);
    const baseUrl = imagesRes.baseUrl;
    const hash = imagesRes.chapter.hash;
    const pageFiles = imagesRes.chapter.data;
    const pages = pageFiles.map(f => `${baseUrl}/data/${hash}/${f}`);

    const currentIndex = sortedChapters.findIndex(c => c.id === chapterId);
    const prevChapter = currentIndex > 0 ? sortedChapters[currentIndex - 1] : null;
    const nextChapter = currentIndex < sortedChapters.length - 1 ? sortedChapters[currentIndex + 1] : null;

    return {
        pages,
        currentPage: 0,
        totalPages: pages.length,
        chapterId,
        mangaId,
        mangaTitle: getMangaTitle(manga),
        chapterList: allChapters,
        currentIndex,
        prevChapter,
        nextChapter,
        direction: 'ltr',
        scaling: 'width',
        autoScroll: false
    };
}

function getChapterNum(chapterId) {
    const ch = readerState.chapterList.find(c => c.id === chapterId);
    return ch?.attributes?.chapter || '?';
}

function setupReaderEvents() {
    document.getElementById('prev-page')?.addEventListener('click', () => navigateToPage(-1));
    document.getElementById('next-page')?.addEventListener('click', () => navigateToPage(1));
    document.getElementById('nav-left')?.addEventListener('click', () => navigateToPage(-1));
    document.getElementById('nav-right')?.addEventListener('click', () => navigateToPage(1));

    document.getElementById('page-input')?.addEventListener('change', (e) => {
        const page = parseInt(e.target.value);
        if (page >= 1 && page <= readerState.totalPages) navigateToPage(page - 1 - readerState.currentPage);
    });

    document.getElementById('reader-back')?.addEventListener('click', () => {
                if (readerState.mangaId) window.__APP__.router.navigate(`/manga/${readerState.mangaId}`);
    });

    document.getElementById('reader-download')?.addEventListener('click', () => {
        showToast('Download not available in browser', 'info');
    });

    document.getElementById('reader-fullscreen')?.addEventListener('click', toggleFullscreen);

    document.getElementById('reader-settings')?.addEventListener('click', () => {
        document.getElementById('reader-settings-panel').classList.add('active');
        document.getElementById('settings-overlay').classList.add('active');
    });

    document.getElementById('settings-close')?.addEventListener('click', closeSettings);
    document.getElementById('settings-overlay')?.addEventListener('click', closeSettings);

    document.getElementById('reader-chapters')?.addEventListener('click', () => {
        document.getElementById('chapter-list-panel').classList.add('active');
        document.getElementById('chapter-list-overlay').classList.add('active');
    });

    document.getElementById('chapter-list-close')?.addEventListener('click', closeChapterList);
    document.getElementById('chapter-list-overlay')?.addEventListener('click', closeChapterList);

    document.getElementById('chapter-list-content')?.addEventListener('click', (e) => {
        const header = e.target.closest('.volume-header');
        if (header) {
            const group = header.closest('.volume-group');
            if (group) {
                group.classList.toggle('collapsed');
                const toggle = header.querySelector('.volume-toggle');
                if (toggle) toggle.setAttribute('aria-expanded', !group.classList.contains('collapsed'));
            }
        }
    });

    document.getElementById('shortcuts-close')?.addEventListener('click', () => {
        document.getElementById('reader-shortcuts-hint').classList.remove('active');
    });

    setupSettingsControls();
    setupTouchNavigation();
    setupImageClickToggle();
    setupKeyboardShortcuts();
    setupImageLongPress();

    document.getElementById('chapter-search')?.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        document.querySelectorAll('.chapter-list-item').forEach(item => {
            item.style.display = item.textContent.toLowerCase().includes(term) ? 'flex' : 'none';
        });
    });
}

function setupSettingsControls() {
    document.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-mode');
            readerState.mode = mode;
            const container = document.getElementById('reader-container');
            const pages = document.getElementById('reader-pages');
            container.classList.toggle('strip-mode', mode === 'strip');
            pages.classList.toggle('strip-mode', mode === 'strip');
            container.setAttribute('data-mode', mode);
            document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            saveReaderPrefs();
            if (mode === 'strip') setupStripScroll();
        });
    });

    document.querySelectorAll('[data-direction]').forEach(btn => {
        btn.addEventListener('click', () => {
            readerState.direction = btn.getAttribute('data-direction');
            document.getElementById('reader-container').setAttribute('data-direction', readerState.direction);
            document.querySelectorAll('[data-direction]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            saveReaderPrefs();
        });
    });

    document.querySelectorAll('[data-scaling]').forEach(btn => {
        btn.addEventListener('click', () => {
            readerState.scaling = btn.getAttribute('data-scaling');
            document.getElementById('reader-container').setAttribute('data-scaling', readerState.scaling);
            document.querySelectorAll('[data-scaling]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            saveReaderPrefs();
        });
    });

    document.getElementById('auto-scroll')?.addEventListener('change', (e) => {
        readerState.autoScroll = e.target.checked;
        const speedGroup = document.getElementById('auto-scroll-speed-group');
        if (speedGroup) speedGroup.style.display = e.target.checked ? '' : 'none';
        if (e.target.checked) startAutoScroll();
        else stopAutoScroll();
        saveReaderPrefs();
    });

    document.getElementById('scroll-speed')?.addEventListener('input', (e) => {
        readerState.autoScrollSpeed = parseInt(e.target.value);
        document.getElementById('scroll-speed-value').textContent = `${readerState.autoScrollSpeed}ms`;
        if (readerState.autoScroll) {
            stopAutoScroll();
            startAutoScroll();
        }
        saveReaderPrefs();
    });

    document.querySelectorAll('.filter-controls input[type="range"]').forEach(input => {
        input.addEventListener('input', () => {
            const type = input.id.split('-')[0];
            document.getElementById(`${type}-value`).textContent = `${input.value}%`;
            applyFilter(type, input.value);
        });
    });

    document.getElementById('reset-filters')?.addEventListener('click', () => {
        document.querySelectorAll('.filter-controls input[type="range"]').forEach(input => {
            input.value = 100;
            const type = input.id.split('-')[0];
            document.getElementById(`${type}-value`).textContent = '100%';
            applyFilter(type, 100);
        });
    });

    const overlaySlider = document.getElementById('brightness-overlay');
    const overlay = document.getElementById('reader-brightness-overlay');
    const overlayVal = document.getElementById('brightness-overlay-value');
        if (overlaySlider && overlay) {
            const savedVal = parseInt(overlaySlider.value);
            overlaySlider.addEventListener('input', () => {
                const val = parseInt(overlaySlider.value);
                overlayVal.textContent = `${val}%`;
                if (val < 0) {
                    overlay.style.background = '#000';
                    overlay.style.opacity = Math.abs(val) / 100;
                } else if (val > 0) {
                    overlay.style.background = '#fff';
                    overlay.style.opacity = val / 100;
                } else {
                    overlay.style.opacity = 0;
                }
                const prefs = getItem('preferences', {});
                prefs.brightness_overlay = val;
                setItem('preferences', prefs);
            });
        }
}

function applyFilter(type, value) {
    document.querySelectorAll('.reader-page img').forEach(img => {
        const current = img.style.filter || 'brightness(100%) contrast(100%) sepia(0%)';
        const parts = {
            brightness: current.match(/brightness\(([^)]+)\)/)?.[1] || '100%',
            contrast: current.match(/contrast\(([^)]+)\)/)?.[1] || '100%',
            sepia: current.match(/sepia\(([^)]+)\)/)?.[1] || '0%'
        };
        parts[type] = `${value}%`;
        img.style.filter = `brightness(${parts.brightness}) contrast(${parts.contrast}) sepia(${parts.sepia})`;
    });
}

function setupTouchNavigation() {
    const pages = document.getElementById('reader-pages');
    if (!pages) return;

    pages.addEventListener('touchstart', (e) => {
        readerState.touchStartX = e.touches[0].clientX;
        readerState.isScrolling = false;
    }, { passive: true });

    pages.addEventListener('touchmove', (e) => {
        if (!readerState.touchStartX) return;
        const diff = readerState.touchStartX - e.touches[0].clientX;
        if (Math.abs(diff) > 10) readerState.isScrolling = true;
    }, { passive: true });

    pages.addEventListener('touchend', (e) => {
        if (!readerState.touchStartX || readerState.isScrolling) {
            readerState.touchStartX = 0;
            readerState.isScrolling = false;
            return;
        }
        readerState.touchEndX = e.changedTouches[0].clientX;
        const diff = readerState.touchStartX - readerState.touchEndX;
        if (Math.abs(diff) > 50) navigateToPage(diff > 0 ? 1 : -1);
        readerState.touchStartX = 0;
        readerState.touchEndX = 0;
        readerState.isScrolling = false;
    });
}

function setupImageClickToggle() {
    const container = document.getElementById('reader-pages');
    if (!container) return;

    container.addEventListener('click', (e) => {
        if (readerState.mode === 'strip') return;
        const img = e.target.closest('img');
        if (!img) return;
        const toolbar = document.getElementById('reader-toolbar');
        if (toolbar) {
            const navOverlays = document.querySelectorAll('.reader-nav-overlay');
            const wasHidden = toolbar.classList.contains('hidden');
            toolbar.classList.toggle('hidden', !wasHidden);
            navOverlays.forEach(o => o.style.display = wasHidden ? '' : 'none');
            setTimeout(() => navOverlays.forEach(o => o.style.display = ''), 3000);
        }
    });
}

function setupImageLongPress() {
    let longPressTimer;
    const container = document.getElementById('reader-pages');
    if (!container) return;

    container.addEventListener('touchstart', (e) => {
        const img = e.target.closest('img');
        if (!img || !img.src) return;
        longPressTimer = setTimeout(() => {
            const menu = document.createElement('div');
            menu.className = 'reader-context-menu';
            menu.innerHTML = `
                <button data-action="save">Save Image</button>
                <button data-action="copy">Copy URL</button>
            `;
            menu.style.position = 'fixed';
            menu.style.left = `${e.touches[0].clientX}px`;
            menu.style.top = `${e.touches[0].clientY}px`;
            document.body.appendChild(menu);
            const existing = document.querySelector('.reader-context-menu');
            if (existing && existing !== menu) existing.remove();

            menu.querySelector('[data-action="save"]').addEventListener('click', () => {
                const a = document.createElement('a');
                a.href = img.src;
                a.download = img.src.split('/').pop();
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                menu.remove();
            });
            menu.querySelector('[data-action="copy"]').addEventListener('click', () => {
                navigator.clipboard?.writeText(img.src);
                showToast('URL copied', 'success');
                menu.remove();
            });
        }, 600);
    }, { passive: true });

    container.addEventListener('touchend', () => clearTimeout(longPressTimer), { passive: true });
    container.addEventListener('touchmove', () => clearTimeout(longPressTimer), { passive: true });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.reader-context-menu')) {
            document.querySelector('.reader-context-menu')?.remove();
        }
    });
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
            e.preventDefault();
            navigateToPage(e.key === 'ArrowLeft' ? -1 : 1);
        } else if (e.key === 'f' || e.key === 'F') {
            e.preventDefault();
            toggleFullscreen();
        } else if (e.key === 'm' || e.key === 'M') {
            e.preventDefault();
            toggleReaderMode();
        } else if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
            e.preventDefault();
            document.getElementById('reader-shortcuts-hint').classList.toggle('active');
        } else if (e.key === 'Escape') {
            document.getElementById('reader-shortcuts-hint').classList.remove('active');
        } else if (e.key === 'Home') {
            e.preventDefault();
            navigateToPage(-readerState.currentPage);
        } else if (e.key === 'End') {
            e.preventDefault();
            navigateToPage(readerState.totalPages - 1 - readerState.currentPage);
        }
    });
}

function navigateToPage(direction) {
    const newPage = readerState.currentPage + direction;
    if (newPage < 0 || newPage >= readerState.totalPages) {
        if (direction > 0 && readerState.nextChapter) {
            showChapterTransition(readerState.nextChapter, 'next');
        } else if (direction < 0 && readerState.prevChapter) {
            showChapterTransition(readerState.prevChapter, 'prev');
        }
        return;
    }

    readerState.currentPage = newPage;

    const pageInput = document.getElementById('page-input');
    if (pageInput) pageInput.value = newPage + 1;

    document.querySelectorAll('.reader-page').forEach((page, i) => {
        page.classList.toggle('active', i === newPage);
    });

    // Smooth scroll to top on page flip (single page mode)
    if (readerState.mode !== 'strip') {
        const container = document.getElementById('reader-container');
        if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Hide chapter transition card when navigating within chapter
    const card = document.getElementById('chapter-transition-card');
    if (card) card.classList.remove('active');
    const chapterTransitionBtn = document.getElementById('chapter-transition-btn');
    if (chapterTransitionBtn) {
        chapterTransitionBtn.replaceWith(chapterTransitionBtn.cloneNode(true));
    }

    saveProgress();
    preloadNextPage(newPage);
    stopAutoScroll();
    if (readerState.autoScroll) startAutoScroll();
}

function preloadNextPage(currentPage) {
    const nextIndex = currentPage + 1;
    if (nextIndex >= readerState.totalPages) return;
    const nextImg = document.querySelector(`.reader-page[data-page="${nextIndex}"] img`);
    if (nextImg && nextImg.getAttribute('loading') !== 'eager') {
        nextImg.setAttribute('loading', 'eager');
        const src = nextImg.getAttribute('src');
        if (src) {
            const preloader = new Image();
            preloader.src = src;
        }
    }
}

function showChapterTransition(chapter, type) {
    const existing = document.getElementById('chapter-transition-card');
    if (existing) existing.remove();
    if (readerState.transitionTimer) clearInterval(readerState.transitionTimer);

    const chNum = chapter?.attributes?.chapter || '?';
    const card = document.createElement('div');
    card.id = 'chapter-transition-card';
    card.className = 'chapter-transition-card active';

    let timer = 3;
    card.innerHTML = `
        <div class="chapter-transition-info">
            <span class="chapter-transition-label">${type === 'next' ? 'Next Chapter' : 'Previous Chapter'}</span>
            <span class="chapter-transition-title">Chapter ${chNum}</span>
        </div>
        <button class="btn btn-primary" id="chapter-transition-btn">Open <span class="transition-countdown">(${timer}s)</span></button>
    `;

    document.getElementById('reader-pages').parentElement.appendChild(card);

    const btn = document.getElementById('chapter-transition-btn');
    const countdown = card.querySelector('.transition-countdown');

    readerState.transitionTimer = setInterval(() => {
        timer--;
        if (timer <= 0) {
            clearInterval(readerState.transitionTimer);
            readerState.transitionTimer = null;
            window.__APP__.router.navigate(`/read/${chapter.id}`);
        } else if (countdown) {
            countdown.textContent = `(${timer}s)`;
        }
    }, 1000);

    btn.addEventListener('click', () => {
        clearInterval(readerState.transitionTimer);
        readerState.transitionTimer = null;
        window.__APP__.router.navigate(`/read/${chapter.id}`);
    });
}

function saveProgress() {
    if (readerState.mangaId && readerState.chapterId) {
        updateReadingProgress(readerState.mangaId, readerState.chapterId, readerState.currentPage, {
            mangaTitle: readerState.mangaTitle,
            chapterNum: getChapterNum(readerState.chapterId)
        });
    }
}

function loadReaderProgress() {
    if (!readerState.mangaId) return;
    const progress = getReadingProgressForManga(readerState.mangaId);
    if (progress && progress.chapter_id === readerState.chapterId && progress.page > 0) {
        navigateToPage(progress.page - readerState.currentPage);
    }
}

function startAutoScroll() {
    stopAutoScroll();
    readerState.autoScrollTimer = setInterval(() => {
        if (readerState.currentPage < readerState.totalPages - 1) navigateToPage(1);
        else stopAutoScroll();
    }, readerState.autoScrollSpeed);
}

function stopAutoScroll() {
    if (readerState.autoScrollTimer) {
        clearInterval(readerState.autoScrollTimer);
        readerState.autoScrollTimer = null;
    }
}

function closeSettings() {
    document.getElementById('reader-settings-panel').classList.remove('active');
    document.getElementById('settings-overlay').classList.remove('active');
}

function closeChapterList() {
    document.getElementById('chapter-list-panel').classList.remove('active');
    document.getElementById('chapter-list-overlay').classList.remove('active');
}

function saveReaderPrefs() {
    setItem('preferences', {
        ...getItem('preferences', {}),
        reading_direction: readerState.direction,
        image_scaling: readerState.scaling,
        reading_mode: readerState.mode,
        auto_advance: readerState.autoScroll,
        auto_scroll_speed: readerState.autoScrollSpeed
    });
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
        document.body.classList.add('reader-fullscreen');
    } else {
        document.exitFullscreen?.();
        document.body.classList.remove('reader-fullscreen');
    }
}

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
        document.body.classList.remove('reader-fullscreen');
    }
});

function toggleReaderMode() {
    const newMode = readerState.mode === 'single' ? 'strip' : 'single';
    const btn = document.querySelector(`[data-mode="${newMode}"]`);
    if (btn) btn.click();
}

function setupStripScroll() {
    const pagesEl = document.getElementById('reader-pages');
    if (!pagesEl) return;

    let lastScrollY = 0;
    let scrollTimeout;

    const toolbar = document.getElementById('reader-toolbar');

    const onScroll = () => {
        const scrollEl = pagesEl.parentElement;
        const currentScrollY = scrollEl.scrollTop;
        const delta = currentScrollY - lastScrollY;

        // Auto-hide toolbar
        if (toolbar) {
            if (delta > 20) {
                toolbar.classList.add('hidden');
            } else if (delta < -10) {
                toolbar.classList.remove('hidden');
            }
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => toolbar.classList.remove('hidden'), 2000);
        }
        lastScrollY = currentScrollY;

        const pages = pagesEl.querySelectorAll('.reader-page');
        let closestPage = 0;
        let closestDist = Infinity;
        const center = window.innerHeight / 2 + scrollEl.getBoundingClientRect().top;

        pages.forEach((page, i) => {
            const rect = page.getBoundingClientRect();
            const pageCenter = rect.top + rect.height / 2;
            const dist = Math.abs(center - pageCenter);
            if (dist < closestDist) {
                closestDist = dist;
                closestPage = i;
            }
        });

        if (closestPage !== readerState.currentPage) {
            readerState.currentPage = closestPage;
            const pageInput = document.getElementById('page-input');
            if (pageInput) pageInput.value = closestPage + 1;
            saveProgress();

            pages.forEach((p, i) => p.classList.toggle('strip-active', i === closestPage));
        }
    };

    pagesEl.parentElement.addEventListener('scroll', onScroll, { passive: true });
    setTimeout(onScroll, 200);
}
