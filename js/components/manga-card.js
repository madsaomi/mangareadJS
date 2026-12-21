import { escapeHtml, getMangaTitle, getCoverUrl, getRating, getYear, getStatus } from '../utils/helpers.js';
import { getCollections } from '../utils/storage.js';

export function createMangaCard(manga, { showActions = true, library = false, collection = '' } = {}) {
    const card = document.createElement('div');
    card.className = 'manga-card';
    card.dataset.mangaId = manga.id;

    const title = escapeHtml(getMangaTitle(manga));
    const coverUrl = escapeHtml(getCoverUrl(manga) || '/images/no-cover.svg');
    const year = getYear(manga);
    const rating = getRating(manga);
    const status = escapeHtml(getStatus(manga));

    const inLibrary = Object.values(getCollections()).some(arr => arr.includes(manga.id));

    card.innerHTML = `
        <a href="/manga/${escapeHtml(manga.id)}" class="manga-card-link" data-link aria-label="${title}">
            <div class="manga-card-cover">
                <img src="${coverUrl}" alt="" loading="lazy" width="256" height="364" class="img-loading" onload="this.classList.remove('img-loading');this.classList.add('img-loaded')" onerror="this.classList.remove('img-loading');this.outerHTML='<div class=\\'no-cover\\'><svg viewBox=\\'0 0 24 24\\' width=\\'48\\' height=\\'48\\' fill=\\'none\\' stroke=\\'currentColor\\' stroke-width=\\'1.5\\'><path d=\\'M4 19.5A2.5 2.5 0 0 1 6.5 17H20\\'/><path d=\\'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z\\'/></svg></div>'">
                ${status ? `<span class="status-badge status-${escapeHtml(getStatus(manga).toLowerCase())}">${status}</span>` : ''}
            </div>
            <div class="manga-card-info">
                <h3 class="manga-card-title">${title}</h3>
                <div class="manga-card-meta">
                    ${year ? `<span class="manga-year">${year}</span>` : ''}
                    ${rating > 0 ? `
                        <span class="manga-rating">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                            </svg>
                            ${rating.toFixed(2)}
                        </span>
                    ` : ''}
                </div>
            </div>
        </a>
        ${showActions ? `
        <div class="manga-card-actions">
            <button class="icon-btn add-to-library" data-manga-id="${escapeHtml(manga.id)}" aria-label="${inLibrary ? 'In library' : 'Add to library'}" title="${inLibrary ? 'In library' : 'Add to library'}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="${inLibrary ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                </svg>
            </button>
        </div>
        ` : ''}
    `;

    return card;
}
