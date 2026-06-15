import { getManga, showToast, showLoading } from '../utils/api.js';
import { getCollections, addToCollection, removeFromCollection, getReadingProgress } from '../utils/storage.js';
import { getMangaTitle, getCoverUrl, getYear } from '../utils/helpers.js';

const COLLECTIONS = ['reading', 'plan_to_read', 'completed', 'dropped'];
const COLLECTION_LABELS = { reading: 'Reading', plan_to_read: 'Plan to Read', completed: 'Completed', dropped: 'Dropped' };

let libraryState = {
    currentCollection: 'reading',
    mangaCache: {}
};

export const LibraryPage = {
    async render() {
        const collections = getCollections();
        const progress = getReadingProgress();

        const tabs = COLLECTIONS.map(c => `
            <button class="tab-btn ${c === 'reading' ? 'active' : ''}" data-collection="${c}" role="tab" ${c === 'reading' ? 'aria-selected="true"' : ''}>
                ${COLLECTION_LABELS[c]}
                <span class="tab-count" id="${c}-count">${(collections[c] || []).length}</span>
            </button>
        `).join('');

        const EMTPY_ICONS = {
            reading: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
            plan_to_read: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>',
            completed: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>',
            dropped: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
        };

        const grids = COLLECTIONS.map(c => `
            <div class="library-grid" id="${c}-grid" ${c !== 'reading' ? 'hidden' : ''}></div>
            <div class="empty-state" id="${c}-empty" ${c === 'reading' ? 'hidden' : ''}>
                ${EMTPY_ICONS[c]}
                <h2>Nothing ${c === 'reading' ? 'read' : c === 'plan_to_read' ? 'planned' : c === 'completed' ? 'completed' : 'dropped'} yet</h2>
                <p>${c === 'dropped' ? 'Manga you drop will appear here.' : 'Add manga to your ' + COLLECTION_LABELS[c].toLowerCase() + ' collection from the catalog or manga page.'}</p>
                <a href="/catalog" class="btn btn-primary" data-link>Browse Catalog</a>
            </div>
        `).join('');

        return {
            title: 'Library - MangaRed',
            html: `
                <div class="library-page">
                    <h1 style="margin-bottom: var(--space-4)">My Library</h1>
                    <div class="library-tabs" role="tablist">${tabs}</div>
                    <div class="library-search">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <input type="search" id="library-search" placeholder="Search in collection..." aria-label="Search in collection">
                    </div>
                    ${grids}
                </div>

                <div class="modal-overlay" id="modal-overlay"></div>
                <div class="modal-content" id="collection-modal" style="display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:var(--z-modal)">
                    <div class="modal-header">
                        <h3>Move to Collection</h3>
                        <button class="icon-btn" id="modal-close" aria-label="Close">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="collection-options">
                        ${COLLECTIONS.map(c => `
                            <button class="collection-option" data-collection="${c}">
                                <div class="option-icon ${c}">
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                                    </svg>
                                </div>
                                <span>${COLLECTION_LABELS[c]}</span>
                            </button>
                        `).join('')}
                        <button class="collection-option" data-collection="remove">
                            <div class="option-icon remove">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </div>
                            <span>Remove from Library</span>
                        </button>
                    </div>
                </div>
            `
        };
    },

    async onMount(container) {
        setupLibraryEvents();
        await loadCollection('reading');
    }
};

function setupLibraryEvents() {
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', async () => {
            const collection = tab.getAttribute('data-collection');
            libraryState.currentCollection = collection;
            document.querySelectorAll('.tab-btn').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            COLLECTIONS.forEach(c => {
                const grid = document.getElementById(`${c}-grid`);
                const empty = document.getElementById(`${c}-empty`);
                if (grid) grid.hidden = c !== collection;
                if (empty) empty.hidden = c !== collection;
            });
            await loadCollection(collection);
        });
    });

    const searchInput = document.getElementById('library-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            document.querySelectorAll('.library-grid .manga-card').forEach(card => {
                const title = card.querySelector('.manga-card-title')?.textContent?.toLowerCase() || '';
                card.style.display = title.includes(term) ? '' : 'none';
            });
        });
    }

    document.getElementById('modal-close')?.addEventListener('click', closeModal);
    document.getElementById('modal-overlay')?.addEventListener('click', closeModal);

    document.getElementById('collection-modal')?.addEventListener('click', async (e) => {
        const option = e.target.closest('.collection-option');
        if (!option) return;
        const collection = option.getAttribute('data-collection');
        const mangaId = document.getElementById('collection-modal').dataset.mangaId;
        const currentCollection = document.getElementById('collection-modal').dataset.currentCollection;

        if (collection === 'remove') {
            removeFromCollection(mangaId, currentCollection);
            showToast('Removed from library', 'info');
        } else if (collection !== currentCollection) {
            addToCollection(mangaId, collection);
            showToast(`Moved to ${COLLECTION_LABELS[collection]}`, 'success');
        }
        closeModal();
        updateTabCounts();
        await loadCollection(libraryState.currentCollection);
    });
}

async function loadCollection(collection) {
    const collections = getCollections();
    const mangaIds = collections[collection] || [];
    const grid = document.getElementById(`${collection}-grid`);
    const empty = document.getElementById(`${collection}-empty`);

    if (!grid) return;

    if (mangaIds.length === 0) {
        grid.innerHTML = '';
        if (empty) empty.hidden = false;
        return;
    }

    if (empty) empty.hidden = true;
    showLoading(true);

    try {
        const mangas = (await Promise.all(mangaIds.map(id => getManga(id).catch(() => null))))
            .filter(Boolean);

        grid.innerHTML = mangas.map(manga => createLibraryCard(manga, collection)).join('');
    } catch {
        showToast('Failed to load collection', 'error');
    }
    showLoading(false);
}

function createLibraryCard(manga, collection) {
    const title = getMangaTitle(manga);
    const coverUrl = getCoverUrl(manga) || '/images/no-cover.svg';
    const year = getYear(manga);
    const progress = getReadingProgress();
    const mangaProgress = progress[manga.id];
    const progressText = mangaProgress?.chapter_id
        ? `Ch. ${getChapterNumFromList(manga.id, mangaProgress.chapter_id)} (Page ${mangaProgress.page || 0})`
        : 'Not started';

    return `
        <div class="manga-card" data-manga-id="${manga.id}">
            <a href="/manga/${manga.id}" class="manga-card-link" data-link aria-label="${title}">
                <div class="manga-card-cover">
                    <img src="${coverUrl}" alt="" loading="lazy" width="256" height="364">
                </div>
                <div class="manga-card-info">
                    <h3 class="manga-card-title">${title}</h3>
                    <div class="manga-card-meta">
                        ${year ? `<span class="manga-year">${year}</span>` : ''}
                        <span class="progress-text">${progressText}</span>
                    </div>
                </div>
            </a>
            <div class="manga-card-actions">
                <button class="icon-btn move-to-collection" data-manga-id="${manga.id}" data-collection="${collection}" aria-label="Move to collection" title="Move to collection">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M3 6h18M3 6l2-2M3 6l2 2M19 6h2M21 6l-2-2M21 6l-2 2M3 12h18M3 12l2-2M3 12l2 2M19 12h2M21 12l-2-2M21 12l-2 2M3 18h18M3 18l2-2M3 18l2 2M19 18h2M21 18l-2-2M21 18l-2 2"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function getChapterNumFromList(mangaId, chapterId) {
    return '?';
}

function updateTabCounts() {
    const collections = getCollections();
    COLLECTIONS.forEach(c => {
        const el = document.getElementById(`${c}-count`);
        if (el) el.textContent = (collections[c] || []).length;
    });
}

function openModal(mangaId, collection) {
    const modal = document.getElementById('collection-modal');
    const overlay = document.getElementById('modal-overlay');
    if (modal && overlay) {
        modal.dataset.mangaId = mangaId;
        modal.dataset.currentCollection = collection;
        modal.style.display = 'block';
        overlay.classList.add('active');
    }
}

function closeModal() {
    const modal = document.getElementById('collection-modal');
    const overlay = document.getElementById('modal-overlay');
    if (modal) modal.style.display = 'none';
    if (overlay) overlay.classList.remove('active');
}

function setupDelegatedEvents() {
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.move-to-collection');
        if (btn) {
            e.preventDefault();
            e.stopPropagation();
            const mangaId = btn.getAttribute('data-manga-id');
            const collection = btn.getAttribute('data-collection');
            openModal(mangaId, collection);
        }
    });
}

setupDelegatedEvents();

export { COLLECTIONS, COLLECTION_LABELS };
