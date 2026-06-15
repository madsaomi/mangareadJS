import { getManga, getMangaChapters, getRelatedManga, showToast, showLoading } from '../utils/api.js';
import { getMangaTitle, getCoverUrl, getRating, getYear } from '../utils/helpers.js';
import { addToCollection, removeFromCollection, getReadingProgressForManga, getCollections, addRecentlyViewed } from '../utils/storage.js';
import { createMangaCard } from '../components/manga-card.js';
import { renderChapterList } from '../components/chapter-list.js';
import { COLLECTIONS, COLLECTION_LABELS } from './library.js';

export const MangaDetailPage = {
    async render(params) {
        const mangaId = params.id;
        if (!mangaId) {
            return { title: 'Error', html: '<div class="empty-state"><h2>Invalid manga ID</h2></div>' };
        }

        showLoading(true);
        let manga, chaptersData, relatedData;
        try {
            [manga, chaptersData, relatedData] = await Promise.all([
                getManga(mangaId),
                getMangaChapters(mangaId, { limit: 500 }),
                getRelatedManga(mangaId).catch(() => [])
            ]);
        } catch (err) {
            showLoading(false);
            console.error('Manga detail error:', err);
            return { title: 'Error', html: `<div class="empty-state"><h2>Failed to load manga</h2><p>${err.message}</p><a href="/catalog" class="btn btn-primary" data-link>Back to Catalog</a></div>` };
        }

        const attrs = manga.attributes || {};
        const title = getMangaTitle(manga);
        const coverUrl = getCoverUrl(manga);
        const year = getYear(manga);
        const rating = getRating(manga);
        const chapters = chaptersData.data || [];
        addRecentlyViewed(mangaId, { title, coverUrl });
        const status = attrs.status || '';
        const description = attrs.description?.en || 'No description available.';
        const tags = (attrs.tags || []).map(t => ({ id: t.id, name: t.attributes?.name?.en || '' })).filter(t => t.name);
        const inLibrary = Object.values(getCollections()).some(arr => arr.includes(mangaId));
        const authors = (manga.relationships || []).filter(r => r.type === 'author').map(r => r.attributes?.name).filter(Boolean);
        const artists = (manga.relationships || []).filter(r => r.type === 'artist').map(r => r.attributes?.name).filter(Boolean);

        showLoading(false);

        const altTitles = Object.entries(attrs.title || {}).filter(([k]) => k !== 'en');
        const readingProgress = getReadingProgressForManga(mangaId);
        window.__chaptersData = chapters;

        return {
            title: `${title} - MangaRed`,
            html: `
                <div class="manga-detail-page">
                    <div class="md-header">
                        <div class="md-cover-wrap">
                            ${coverUrl ? `<img src="${coverUrl}" alt="${title}" width="300" height="420" class="md-cover" loading="lazy">` : '<div class="empty-state md-cover-fallback">No cover</div>'}
                        </div>
                        <div class="md-info">
                            <div class="md-badges">
                                ${status ? `<span class="md-badge md-status status-${status.toLowerCase()}">${status}</span>` : ''}
                                ${rating > 0 ? `<span class="md-badge md-rating">★ ${rating.toFixed(1)}</span>` : ''}
                                ${year ? `<span class="md-badge md-year">${year}</span>` : ''}
                            </div>
                            <h1 class="md-title">${title}</h1>
                            ${altTitles.length ? `
                            <div class="md-alt-titles">
                                ${altTitles.slice(0, 3).map(([lang, val]) => `<span class="md-alt-line"><span class="md-alt-lang">${lang.toUpperCase()}</span>${val}</span>`).join('')}
                                ${altTitles.length > 3 ? `<span class="md-alt-more">+${altTitles.length - 3} more</span>` : ''}
                            </div>` : ''}
                            ${authors.length ? `<div class="md-creators"><span>by</span> ${authors.join(', ')}${artists.length ? ` <span>·</span> ${artists.join(', ')}` : ''}</div>` : ''}

                            <p class="md-desc ${description.length > 250 ? 'collapsed' : ''}" id="desc-text">${description}</p>
                            ${description.length > 250 ? '<button class="md-desc-toggle" id="desc-toggle">Show more</button>' : ''}

                            ${tags.length ? `
                            <div class="md-tags">
                                ${tags.map(t => `<a href="/catalog?tag=${encodeURIComponent(t.name)}" class="md-tag" data-link>${t.name}</a>`).join('')}
                            </div>` : ''}

                            <div class="md-actions">
                                ${chapters.length ? `<a href="/read/${chapters[chapters.length - 1].id}" class="btn btn-primary" data-link>Read Now</a>` : ''}
                                ${readingProgress ? `<a href="/read/${readingProgress.chapter_id}" class="btn btn-secondary" data-link>Continue Ch. ${readingProgress.chapterNum || '?'}</a>` : ''}
                                ${inLibrary ? `
                                <div class="collection-selector">
                                    <button class="btn btn-secondary collection-current" data-manga-id="${mangaId}">
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                                        In Library
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                                    </button>
                                    <div class="collection-dropdown" id="collection-dropdown">
                                        ${COLLECTIONS.map(c => `<button class="collection-opt" data-collection="${c}" data-manga-id="${mangaId}">${COLLECTION_LABELS[c]}</button>`).join('')}
                                        <button class="collection-opt remove" data-collection="remove" data-manga-id="${mangaId}">Remove</button>
                                    </div>
                                </div>
                                ` : `
                                <button class="btn btn-secondary add-to-library" data-manga-id="${mangaId}">
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                                    Add to Library
                                </button>
                                `}
                            </div>
                        </div>
                    </div>

                    <div class="md-chapters">
                        <div class="md-chapters-header">
                            <h3>${chapters.length} Chapter${chapters.length !== 1 ? 's' : ''}</h3>
                            <div class="md-chapters-controls">
                                ${readingProgress ? `<button class="btn btn-sm btn-primary" id="jump-current-chapter">Current</button>` : ''}
                                <button class="btn btn-sm btn-secondary sort-toggle" data-sort="desc" aria-pressed="true">Newest</button>
                                <button class="btn btn-sm btn-secondary sort-toggle" data-sort="asc" aria-pressed="false">Oldest</button>
                            </div>
                        </div>
                        ${renderChapterList(chapters, mangaId)}
                    </div>

                    ${relatedData?.length ? `
                    <div class="md-related">
                        <h3>Related Manga</h3>
                        <div class="manga-grid" role="list">${relatedData.slice(0, 6).map(m => createMangaCard(m).outerHTML).join('')}</div>
                    </div>` : ''}
                </div>
            `
        };
    },

    onMount(container) {
        const mangaId = container.querySelector('.add-to-library, .collection-current')?.getAttribute('data-manga-id');

        const descText = document.getElementById('desc-text');
        const descToggle = document.getElementById('desc-toggle');
        if (descText && descToggle) {
            descToggle.addEventListener('click', () => {
                const expanded = descToggle.textContent === 'Show less';
                descText.classList.toggle('collapsed', !expanded);
                descToggle.textContent = expanded ? 'Show more' : 'Show less';
            });
        }

        if (!mangaId) return;

        const addBtn = container.querySelector('.add-to-library');
        addBtn?.addEventListener('click', () => {
            addToCollection(mangaId, 'reading');
            addBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"></path>
                </svg>
                Added
            `;
            addBtn.classList.add('added');

            showToast('Added to library', 'success', 5000, {
                label: 'Undo',
                onClick: () => {
                    removeFromCollection(mangaId, 'reading');
                    addBtn.innerHTML = `
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                        </svg>
                        Add to Library
                    `;
                    addBtn.classList.remove('added');
                    showToast('Removed from library', 'info');
                }
            });
        });

        // Collection selector
        const currentBtn = container.querySelector('.collection-current');
        const dropdown = document.getElementById('collection-dropdown');
        if (currentBtn && dropdown) {
            currentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('active');
            });
            document.addEventListener('click', () => dropdown.classList.remove('active'), { once: true });
            dropdown.querySelectorAll('.collection-opt').forEach(opt => {
                opt.addEventListener('click', () => {
                    const collection = opt.getAttribute('data-collection');
                    if (collection === 'remove') {
                        removeFromCollection(mangaId, Object.keys(getCollections()).find(c => (getCollections()[c] || []).includes(mangaId)));
                        showToast('Removed from library', 'info');
                    } else {
                        addToCollection(mangaId, collection);
                        showToast(`Moved to ${COLLECTION_LABELS[collection]}`, 'success');
                    }
                    dropdown.classList.remove('active');
                });
            });
        }

        container.querySelectorAll('.volume-header').forEach(header => {
            header.addEventListener('click', () => {
                header.closest('.volume-group').classList.toggle('collapsed');
                const toggle = header.querySelector('.volume-toggle');
                if (toggle) toggle.setAttribute('aria-expanded', !header.closest('.volume-group').classList.contains('collapsed'));
            });
        });

        document.getElementById('jump-current-chapter')?.addEventListener('click', () => {
            const progress = getReadingProgressForManga(mangaId);
            if (!progress?.chapter_id) return;
            const list = container.querySelector('.chapter-list');
            const target = list?.querySelector(`a[href="/read/${progress.chapter_id}"]`);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                target.style.outline = '2px solid var(--color-primary)';
                setTimeout(() => target.style.outline = '', 2000);
            } else {
                window.__APP__.router.navigate(`/read/${progress.chapter_id}`);
            }
        });

        const sortToggles = container.querySelectorAll('.sort-toggle');
        const chaptersData = window.__chaptersData;
        sortToggles.forEach(toggle => {
            toggle.addEventListener('click', () => {
                const sort = toggle.getAttribute('data-sort');
                const list = container.querySelector('.chapter-list');
                if (!list) return;
                const sorted = [...chaptersData].sort((a, b) => {
                    const aVal = parseFloat(a.attributes?.chapter) || 0;
                    const bVal = parseFloat(b.attributes?.chapter) || 0;
                    return sort === 'asc' ? aVal - bVal : bVal - aVal;
                });
                const tmp = document.createElement('div');
                tmp.innerHTML = renderChapterList(sorted, mangaId);
                list.innerHTML = tmp.querySelector('.chapter-list').innerHTML;
                sortToggles.forEach(t => {
                    const isActive = t === toggle;
                    t.classList.toggle('active', isActive);
                    t.setAttribute('aria-pressed', isActive.toString());
                });
                container.querySelectorAll('.volume-header').forEach(header => {
                    header.addEventListener('click', () => {
                        header.closest('.volume-group').classList.toggle('collapsed');
                        const toggleBtn = header.querySelector('.volume-toggle');
                        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', !header.closest('.volume-group').classList.contains('collapsed'));
                    });
                });
            });
        });
    }
};
