import { getMangaList, getManga, getRandomManga, showToast } from '../utils/api.js';
import { createMangaCard } from '../components/manga-card.js';
import { getReadingProgress, getRecentlyViewed } from '../utils/storage.js';
import { getMangaTitle, getCoverUrl } from '../utils/helpers.js';

export const HomePage = {
    async render() {
        const results = await Promise.allSettled([
            getMangaList({ limit: 10, 'order[followedCount]': 'desc' }),
            getMangaList({ limit: 10, 'order[rating]': 'desc' }),
            getMangaList({ limit: 20, 'order[latestUploadedChapter]': 'desc' }),
        ]);
        const [trending, topRated, latest] = results.map(r => r.status === 'fulfilled' ? r.value : { data: [] });

        const trendingHtml = trending.data?.map(m => createMangaCard(m).outerHTML).join('') || '';
        const topRatedHtml = topRated.data?.map(m => createMangaCard(m).outerHTML).join('') || '';
        const latestHtml = latest.data?.map(m => createMangaCard(m).outerHTML).join('') || '';

        const continueReading = await getContinueReading();
        const recent = getRecentlyViewed().slice(0, 10);

        const recentHtml = recent.some(r => r.coverUrl) ? recent.filter(r => r.coverUrl).map(r => `
            <a href="/manga/${r.id}" class="recent-card" data-link>
                <div class="recent-card-cover">
                    <img src="${r.coverUrl}" alt="${r.title}" loading="lazy" width="80" height="114">
                </div>
                <div class="recent-card-info">
                    <span class="recent-card-title">${r.title}</span>
                    <span class="recent-card-time">${timeAgo(r.viewed)}</span>
                </div>
            </a>
        `).join('') : '';

        return {
            title: 'MangaRed - Read Manga Online',
            html: `
                <div class="home-page">
                    <section class="hero-section" aria-labelledby="hero-title">
                        <div class="hero-content">
                            <h1 id="hero-title" class="hero-title">MangaRed</h1>
                            <p class="hero-subtitle">Read manga online for free. Thousands of titles, updated daily.</p>
                            <div class="hero-actions">
                                <a href="/catalog" class="btn btn-primary btn-lg" data-link>Browse Catalog</a>
                                <button class="btn btn-secondary btn-lg" id="random-manga-btn">Random Manga</button>
                            </div>
                        </div>
                    </section>

                    ${continueReading ? `
                    <section class="manga-section" aria-labelledby="continue-title">
                        <div class="section-header">
                            <h2 id="continue-title" class="section-title">Continue Reading</h2>
                            <a href="/library" class="section-link" data-link>My Library →</a>
                        </div>
                        <div class="continue-grid" id="continue-grid">${continueReading}</div>
                    </section>
                    ` : ''}

                    ${recentHtml ? `
                    <section class="manga-section" aria-labelledby="recent-title">
                        <div class="section-header">
                            <h2 id="recent-title" class="section-title">Recently Viewed</h2>
                        </div>
                        <div class="recent-grid">${recentHtml}</div>
                    </section>
                    ` : ''}

                    ${trending.data?.length ? `
                    <section class="manga-section" aria-labelledby="trending-title">
                        <div class="section-header">
                            <h2 id="trending-title" class="section-title">Trending Now</h2>
                            <a href="/catalog?sort=followedCount" class="section-link" data-link>See All →</a>
                        </div>
                        <div class="manga-grid" role="list">${trendingHtml}</div>
                    </section>
                    ` : ''}

                    ${topRated.data?.length ? `
                    <section class="manga-section" aria-labelledby="top-rated-title">
                        <div class="section-header">
                            <h2 id="top-rated-title" class="section-title">Top Rated</h2>
                            <a href="/catalog?sort=rating" class="section-link" data-link>See All →</a>
                        </div>
                        <div class="manga-grid" role="list">${topRatedHtml}</div>
                    </section>
                    ` : ''}

                    ${latest.data?.length ? `
                    <section class="manga-section" aria-labelledby="latest-title">
                        <div class="section-header">
                            <h2 id="latest-title" class="section-title">Latest Updates</h2>
                            <a href="/catalog?sort=latestUploadedChapter" class="section-link" data-link>View Catalog →</a>
                        </div>
                        <div class="manga-grid manga-grid-large" role="list">${latestHtml}</div>
                        <div class="load-more-container">
                            <button class="btn btn-secondary" id="load-more-latest">Load More</button>
                        </div>
                    </section>
                    ` : ''}
                </div>
            `
        };
    },

    onMount(container) {
        const randomBtn = document.getElementById('random-manga-btn');
        if (randomBtn) {
            randomBtn.addEventListener('click', async () => {
                try {
                    const manga = await getRandomManga();
                    if (manga?.id) {
                        window.__APP__.router.navigate(`/manga/${manga.id}`);
                    }
                } catch {
                    showToast('Failed to get random manga', 'error');
                }
            });
        }

        let offset = 20;
        const loadMoreBtn = document.getElementById('load-more-latest');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', async () => {
                loadMoreBtn.disabled = true;
                loadMoreBtn.innerHTML = '<span class="loading-spinner"></span> Loading...';
                try {
                    const more = await getMangaList({ limit: 20, offset, 'order[latestUploadedChapter]': 'desc' });
                    if (more.data?.length) {
                        const grid = document.querySelector('.manga-grid-large');
                        more.data.forEach(m => grid.appendChild(createMangaCard(m)));
                        offset += 20;
                    }
                    if (!more.data || more.data.length < 20) {
                        loadMoreBtn.remove();
                    }
                } catch (err) {
                    console.error('Load more error:', err);
                    showToast('Failed to load more: ' + (err.message || err), 'error');
                }
                loadMoreBtn.disabled = false;
                loadMoreBtn.innerHTML = 'Load More';
            });
        }
    }
};

async function getContinueReading() {
    const progress = getReadingProgress();
    const entries = Object.entries(progress)
        .sort((a, b) => new Date(b[1].updated) - new Date(a[1].updated))
        .slice(0, 8);

    if (!entries.length) return null;

    const items = await Promise.allSettled(
        entries.map(([mangaId, p]) => getManga(mangaId))
    );

    return items.map((r, i) => {
        if (r.status !== 'fulfilled' || !r.value) return '';
        const manga = r.value;
        const p = entries[i][1];
        const title = getMangaTitle(manga);
        const coverUrl = getCoverUrl(manga);
        return `
            <a href="/read/${p.chapter_id}" class="continue-card" data-link>
                <div class="continue-card-cover">
                    ${coverUrl ? `<img src="${coverUrl}" alt="${title}" loading="lazy" width="80" height="114">` : '<div class="empty-state" style="min-height:114px">No cover</div>'}
                </div>
                <div class="continue-card-info">
                    <strong class="continue-card-title">${title}</strong>
                    <span class="continue-card-chapter">Ch. ${p.chapterNum || '?'} <span class="continue-card-pages">${p.page > 0 ? `· Page ${p.page + 1}` : ''}</span></span>
                    <span class="continue-card-time">${timeAgo(p.updated)}</span>
                </div>
            </a>
        `;
    }).filter(Boolean).join('');
}

function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return `${Math.floor(days / 7)}w ago`;
}
