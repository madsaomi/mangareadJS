import { searchManga, getGenres, getTags, showToast, showLoading } from '../utils/api.js';
import { createMangaCard } from '../components/manga-card.js';
import { skeletonCards } from '../utils/skeleton.js';
import { debounce } from '../utils/helpers.js';
import { renderGenreSidebar, populateGenreList, updateGenreCheckboxes, openSidebar, closeSidebar } from '../components/genre-sidebar.js';

const catalogState = {
    currentPage: 1,
    limit: 24,
    offset: 0,
    total: 0,
    totalPages: 0,
    filters: {
        tags: [],
        excluded_tags: [],
        status: [],
        year: null,
        authors: '',
        sort: 'latestUploadedChapter',
        query: ''
    },
    genres: [],
    loading: false
};

export const CatalogPage = {
    async render(params) {
        catalogState.filters.query = params.q || '';
        catalogState.filters.tags = [];

        if (params.tag) {
            try {
                const tagsData = await getTags();
                const tagItem = (tagsData.data || []).find(t =>
                    t.attributes?.name?.en?.toLowerCase() === params.tag.toLowerCase()
                );
                if (tagItem) catalogState.filters.tags = [tagItem.id];
            } catch {}
        }

        let data;
        try {
            data = await searchManga({
                q: catalogState.filters.query || undefined,
                tags: catalogState.filters.tags.length ? catalogState.filters.tags : undefined,
                limit: catalogState.limit,
                offset: 0,
                sort: catalogState.filters.sort
            });
        } catch {
            data = { data: [], total: 0 };
        }

        catalogState.total = data.total || 0;
        catalogState.totalPages = Math.ceil(catalogState.total / catalogState.limit);
        catalogState.currentPage = 1;
        catalogState.offset = 0;

        const mangaHtml = (data.data || []).map(m => createMangaCard(m).outerHTML).join('');

        return {
            title: params.tag ? `${params.tag} Manga - MangaRed` : catalogState.filters.query ? `Search: ${catalogState.filters.query} - MangaRed` : 'Catalog - MangaRed',
            html: `
                <div class="catalog-page">
                    <div class="section-header">
                        <h1 class="section-title">${params.tag ? `"${params.tag}" Manga` : catalogState.filters.query ? `Search: "${catalogState.filters.query}"` : 'Catalog'}</h1>
                        <div class="catalog-controls">
                            <button class="btn btn-secondary btn-sm" id="sidebar-toggle-lib">
                                Genres
                            </button>
                            <select id="sort-select" class="sort-select">
                                <option value="latestUploadedChapter" ${catalogState.filters.sort === 'latestUploadedChapter' ? 'selected' : ''}>Latest Update</option>
                                <option value="followedCount" ${catalogState.filters.sort === 'followedCount' ? 'selected' : ''}>Most Followed</option>
                                <option value="rating" ${catalogState.filters.sort === 'rating' ? 'selected' : ''}>Highest Rated</option>
                                <option value="createdAt" ${catalogState.filters.sort === 'createdAt' ? 'selected' : ''}>Newest</option>
                                <option value="title" ${catalogState.filters.sort === 'title' ? 'selected' : ''}>Title A-Z</option>
                            </select>
                            <button class="btn btn-secondary btn-sm" id="catalog-filters-toggle">Filters</button>
                        </div>
                    </div>

                    <div class="catalog-filters-panel" id="catalog-filters-panel">
                        <div class="filter-row">
                            <span class="filter-row-label">Status</span>
                            ${['ongoing', 'completed', 'hiatus', 'cancelled'].map(s => `
                                <label class="filter-chip" data-status="${s}">
                                    <input type="checkbox" name="status" value="${s}">
                                    ${s.charAt(0).toUpperCase() + s.slice(1)}
                                </label>
                            `).join('')}
                        </div>
                        <div class="filter-inputs-row">
                            <input type="number" id="year-input" placeholder="Year" min="1900" max="2099">
                            <input type="text" id="author-input" placeholder="Author name">
                        </div>
                        <div class="filter-actions">
                            <button class="btn btn-secondary btn-sm" id="clear-filters">Clear</button>
                            <button class="btn btn-primary btn-sm" id="apply-filters">Apply</button>
                        </div>
                    </div>

                    <div class="manga-grid" id="manga-grid" role="list">
                        ${mangaHtml || '<div class="empty-state"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><h2>No manga found</h2><p>Try adjusting your filters or search query.</p><button class="btn btn-primary btn-sm" id="clear-filters-quick">Clear Filters</button></div>'}
                    </div>

                    ${catalogState.totalPages > 1 ? `
                    <div class="load-more-container">
                        <div class="infinite-scroll-sentinel" id="infinite-scroll-sentinel"></div>
                        <button class="btn btn-secondary" id="load-more-catalog" data-page="${catalogState.currentPage}" data-total="${catalogState.totalPages}" style="display:none">Load More</button>
                    </div>
                    ` : ''}
                </div>
            `
        };
    },

    onMount(container) {
        renderGenreSidebar();
        window.__CATALOG__ = { openSidebar, closeSidebar };

        if (window.innerWidth > 1024) openSidebar();

        loadGenres();

        setupEventListeners();
        setupInfiniteScroll();
    }
};

function setupEventListeners() {
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            catalogState.filters.sort = sortSelect.value;
            resetAndLoad();
        });
    }

    document.getElementById('catalog-filters-toggle')?.addEventListener('click', () => {
        document.getElementById('catalog-filters-panel').classList.toggle('active');
    });

    document.querySelectorAll('.filter-chip input').forEach(cb => {
        cb.addEventListener('change', () => {
            const value = cb.value;
            if (cb.checked) {
                if (!catalogState.filters.status.includes(value)) catalogState.filters.status.push(value);
            } else {
                catalogState.filters.status = catalogState.filters.status.filter(v => v !== value);
            }
            resetAndLoad();
        });
    });

    document.getElementById('year-input')?.addEventListener('change', (e) => {
        catalogState.filters.year = e.target.value ? parseInt(e.target.value) : null;
    });

    const authorInput = document.getElementById('author-input');
    if (authorInput) {
        authorInput.addEventListener('input', debounce(() => {
            catalogState.filters.authors = authorInput.value;
        }, 500));
    }

    document.getElementById('clear-filters')?.addEventListener('click', clearFilters);
    document.getElementById('clear-filters-quick')?.addEventListener('click', clearFilters);

    function clearFilters() {
        catalogState.filters.tags = [];
        catalogState.filters.excluded_tags = [];
        catalogState.filters.status = [];
        catalogState.filters.year = null;
        catalogState.filters.authors = '';
        catalogState.filters.sort = 'latestUploadedChapter';
        document.querySelectorAll('.filter-chip input').forEach(cb => cb.checked = false);
        if (authorInput) authorInput.value = '';
        document.getElementById('year-input').value = '';
        sortSelect.value = 'latestUploadedChapter';
        resetAndLoad();
    }

    document.getElementById('apply-filters')?.addEventListener('click', () => {
        document.getElementById('catalog-filters-panel').classList.remove('active');
        resetAndLoad();
    });

    setupInfiniteScroll();

    setupGenreSidebar();
}

function setupGenreSidebar() {
    let filterMode = 'include';

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            filterMode = tab.getAttribute('data-filter');
            updateGenreCheckboxes(catalogState.filters, filterMode);
        });
    });

    document.getElementById('genre-search-input')?.addEventListener('input', debounce((e) => {
        const term = e.target.value.toLowerCase();
        document.querySelectorAll('.genre-item').forEach(item => {
            const name = item.querySelector('.genre-name').textContent.toLowerCase();
            item.style.display = name.includes(term) ? 'flex' : 'none';
        });
    }, 200));

    document.getElementById('genre-list')?.addEventListener('change', (e) => {
        if (e.target.classList.contains('genre-checkbox')) {
            const id = e.target.value;
            const checked = e.target.checked;
            if (filterMode === 'include') {
                catalogState.filters.tags = checked
                    ? [...catalogState.filters.tags, id]
                    : catalogState.filters.tags.filter(t => t !== id);
            } else {
                catalogState.filters.excluded_tags = checked
                    ? [...catalogState.filters.excluded_tags, id]
                    : catalogState.filters.excluded_tags.filter(t => t !== id);
            }
            updateGenreCheckboxes(catalogState.filters, filterMode);
        }
    });

    document.getElementById('clear-genres')?.addEventListener('click', () => {
        catalogState.filters.tags = [];
        catalogState.filters.excluded_tags = [];
        populateGenreList(catalogState.genres, catalogState.filters);
    });

    document.getElementById('apply-genres')?.addEventListener('click', () => {
        closeSidebar();
        resetAndLoad();
    });
}

function setupInfiniteScroll() {
    const sentinel = document.getElementById('infinite-scroll-sentinel');
    if (!sentinel) return;

    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !catalogState.loading && catalogState.currentPage < catalogState.totalPages) {
            catalogState.currentPage++;
            catalogState.offset = (catalogState.currentPage - 1) * catalogState.limit;
            loadMore();
        }
    }, { rootMargin: '400px' });

    observer.observe(sentinel);
}

async function loadGenres() {
    try {
        const genres = await getGenres();
        catalogState.genres = genres.data || [];
        populateGenreList(catalogState.genres, catalogState.filters);
    } catch { }
}

async function resetAndLoad() {
    catalogState.currentPage = 1;
    catalogState.offset = 0;

    showLoading(true);
    try {
        const data = await searchManga({
            q: catalogState.filters.query || undefined,
            tags: catalogState.filters.tags,
            excludedTags: catalogState.filters.excluded_tags,
            status: catalogState.filters.status,
            year: catalogState.filters.year,
            authors: catalogState.filters.authors,
            limit: catalogState.limit,
            offset: 0,
            sort: catalogState.filters.sort
        });

        catalogState.total = data.total || 0;
        catalogState.totalPages = Math.ceil(catalogState.total / catalogState.limit);

        const grid = document.getElementById('manga-grid');
        grid.innerHTML = (data.data || []).map(m => createMangaCard(m).outerHTML).join('');

        const loadMoreBtn = document.getElementById('load-more-catalog');
        if (loadMoreBtn) {
            loadMoreBtn.style.display = catalogState.currentPage < catalogState.totalPages ? '' : 'none';
        }
    } catch {
        showToast('Failed to load catalog', 'error');
    }
    showLoading(false);

    populateGenreList(catalogState.genres, catalogState.filters);
}

async function loadMore() {
    if (catalogState.loading) return;
    catalogState.loading = true;

    const grid = document.getElementById('manga-grid');
    grid.insertAdjacentHTML('beforeend', skeletonCards(6));

    try {
        const data = await searchManga({
            q: catalogState.filters.query || undefined,
            tags: catalogState.filters.tags,
            excludedTags: catalogState.filters.excluded_tags,
            status: catalogState.filters.status,
            year: catalogState.filters.year,
            authors: catalogState.filters.authors,
            limit: catalogState.limit,
            offset: catalogState.offset,
            sort: catalogState.filters.sort
        });

        grid.querySelectorAll('.skeleton-card-wrapper').forEach(el => el.remove());
        (data.data || []).forEach(m => grid.appendChild(createMangaCard(m)));

        const sentinel = document.getElementById('infinite-scroll-sentinel');
        if (sentinel) {
            sentinel.style.display = catalogState.currentPage < catalogState.totalPages ? '' : 'none';
        }
    } catch {
        showToast('Failed to load more', 'error');
    }
    catalogState.loading = false;
}
