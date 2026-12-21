export function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

export function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => { clearTimeout(timeout); func(...args); };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

export function throttle(func, limit = 100) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

export function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

export function getMangaTitle(manga) {
    const attrs = manga.attributes || {};
    return attrs.title?.en || Object.values(attrs.title || {})[0] || 'Unknown';
}

export function getCoverUrl(manga) {
    const relationships = manga.relationships || [];
    for (const rel of relationships) {
        if (rel.type === 'cover_art' && rel.attributes?.fileName) {
            return `https://uploads.mangadex.org/covers/${manga.id}/${rel.attributes.fileName}.256.jpg`;
        }
    }
    return null;
}

export function getRating(manga) {
    return manga.attributes?.rating?.bayesian || 0;
}

export function getYear(manga) {
    return manga.attributes?.year;
}

export function getStatus(manga) {
    return manga.attributes?.status || '';
}
