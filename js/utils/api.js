const MANGADEX_API = 'https://api.mangadex.org';
const COVER_URL = 'https://uploads.mangadex.org/covers';
const AT_HOME = 'https://api.mangadex.org/at-home/server';

const DEFAULT_INCLUDES = [
    'cover_art', 'author', 'artist', 'tag', 'creator'
];

const cache = new Map();
const CACHE_TTL = 120000; // 2 min

function addParam(url, key, value) {
    if (Array.isArray(value)) {
        value.forEach(v => {
            if (v !== null && v !== undefined) url.searchParams.append(key, v);
        });
    } else if (value !== null && value !== undefined && value !== '') {
        url.searchParams.append(key, value);
    }
}

async function mdRequest(endpoint, params = {}) {
    const url = new URL(`${MANGADEX_API}${endpoint}`);
    Object.entries(params).forEach(([key, value]) => {
        if (key.endsWith('[]')) {
            if (Array.isArray(value)) {
                value.forEach(v => { if (v !== null && v !== undefined) url.searchParams.append(key, v); });
            } else if (value !== null && value !== undefined) {
                url.searchParams.append(key, value);
            }
        } else if (Array.isArray(value)) {
            value.forEach(v => { if (v !== null && v !== undefined) url.searchParams.append(`${key}[]`, v); });
        } else if (value !== null && value !== undefined && value !== '') {
            url.searchParams.append(key, value);
        }
    });

    const cacheKey = url.toString();
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    let retries = 3;
    while (retries > 0) {
        try {
            const res = await fetch(url.toString(), { signal: controller.signal });
            clearTimeout(timeout);
            if (res.status === 429) {
                await new Promise(r => setTimeout(r, 1000));
                retries--;
                continue;
            }
            if (!res.ok) throw new Error(`MangaDex API ${res.status}: ${res.statusText}`);
            const json = await res.json();
            cache.set(cacheKey, { data: json, ts: Date.now() });
            return json;
        } catch (err) {
            clearTimeout(timeout);
            if (err.name === 'AbortError') throw new Error('Request timed out');
            if (retries === 1) throw err;
            retries--;
            await new Promise(r => setTimeout(r, 500));
        }
    }
}

function buildIncludeParams(includes) {
    return includes.reduce((acc, inc) => { acc[`includes[]`] = inc; return acc; }, {});
}

export async function getManga(mangaId) {
    const data = await mdRequest(`/manga/${mangaId}`, {
        'includes[]': DEFAULT_INCLUDES
    });
    return data.data;
}

export async function getMangaChapters(mangaId, { limit = 500, offset = 0, lang = 'en', order = 'desc' } = {}) {
    const data = await mdRequest(`/manga/${mangaId}/feed`, {
        'translatedLanguage[]': lang,
        'order[chapter]': order,
        limit,
        offset,
        'includes[]': ['scanlation_group']
    });
    return data;
}

export async function getChapterImages(chapterId) {
    const res = await fetch(`${AT_HOME}/${chapterId}`);
    if (!res.ok) throw new Error(`Failed to get chapter images: ${res.status}`);
    return res.json();
}

export async function searchManga(params = {}) {
    const queryParams = {};

    if (params.q) queryParams['title'] = params.q;
    if (params.tags) queryParams['includedTags'] = params.tags;
    if (params.excludedTags) queryParams['excludedTags'] = params.excludedTags;
    if (params.status) queryParams['status'] = params.status;
    if (params.year) queryParams['year'] = params.year;
    if (params.authors) queryParams['author'] = params.authors;
    if (params.limit) queryParams['limit'] = params.limit;
    if (params.offset) queryParams['offset'] = params.offset;
    if (params.sort) queryParams[`order[${params.sort}]`] = 'desc';

    queryParams['contentRating[]'] = getContentRatings();
    queryParams['includes[]'] = DEFAULT_INCLUDES;

    if (!params.sort) queryParams['order[followedCount]'] = 'desc';

    return mdRequest('/manga', queryParams);
}

export async function getTags() {
    return mdRequest('/manga/tag');
}

export async function getGenres() {
    const data = await mdRequest('/manga/tag');
    if (!data.data) return { data: [] };
    return {
        data: data.data.filter(tag =>
            tag.attributes?.group === 'genre' || tag.attributes?.group === 'theme'
        )
    };
}

export async function getRandomManga() {
    const data = await mdRequest('/manga/random', {
        'includes[]': DEFAULT_INCLUDES
    });
    return data.data;
}

function getContentRatings() {
    try {
        const prefs = JSON.parse(localStorage.getItem('mangared_data') || '{}')?.preferences;
        if (prefs?.show_nsfw) return ['safe', 'suggestive', 'erotica', 'pornographic'];
    } catch {}
    return ['safe', 'suggestive'];
}

export async function getRelatedManga(mangaId) {
    const data = await mdRequest(`/manga/${mangaId}/related`);
    return data.data || [];
}

export async function getMangaList(params = {}) {
    const queryParams = {
        'contentRating[]': getContentRatings(),
        'includes[]': DEFAULT_INCLUDES,
        ...params
    };
    return mdRequest('/manga', queryParams);
}

export function showToast(message, type = 'info', duration = 3000, action = null) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    if (action) {
        const btn = document.createElement('button');
        btn.className = 'toast-action';
        btn.textContent = action.label;
        btn.addEventListener('click', () => {
            action.onClick();
            clearTimeout(timer);
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        });
        toast.appendChild(btn);
    }
    container.appendChild(toast);
    const timer = setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

export function showProgress() {
    const bar = document.getElementById('progress-bar');
    if (bar) bar.classList.add('loading');
}

export function hideProgress() {
    const bar = document.getElementById('progress-bar');
    if (!bar) return;
    bar.classList.remove('loading');
    bar.style.width = '100%';
    setTimeout(() => { bar.style.width = '0%'; }, 300);
}

export function showLoading(show = true) {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<div class="loading-spinner"></div>';
        document.body.appendChild(overlay);
    }
    overlay.classList.toggle('active', show);
}
