const STORAGE_PREFIX = 'mangared_';

export function getItem(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
        if (item === null) return defaultValue;
        return JSON.parse(item);
    } catch {
        return defaultValue;
    }
}

export function setItem(key, value) {
    try {
        localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
    } catch (e) {
        console.error('localStorage setItem error:', e);
    }
}

export function removeItem(key) {
    try {
        localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch (e) {
        console.error('localStorage removeItem error:', e);
    }
}

export function clearStorage() {
    try {
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith(STORAGE_PREFIX)) localStorage.removeItem(key);
        });
    } catch (e) {
        console.error('localStorage clear error:', e);
    }
}

export function getCollections() {
    return getItem('collections', { reading: [], plan_to_read: [], completed: [], dropped: [] });
}

export function saveCollections(collections) {
    setItem('collections', collections);
}

export function addToCollection(mangaId, collection) {
    const collections = getCollections();
    if (!collections[collection]) return;
    if (!collections[collection].includes(mangaId)) {
        collections[collection].push(mangaId);
    }
    Object.keys(collections).forEach(key => {
        if (key !== collection && collections[key].includes(mangaId)) {
            collections[key] = collections[key].filter(id => id !== mangaId);
        }
    });
    saveCollections(collections);
}

export function removeFromCollection(mangaId, collection) {
    const collections = getCollections();
    if (collections[collection]) {
        collections[collection] = collections[collection].filter(id => id !== mangaId);
        saveCollections(collections);
    }
}

export function getRecentlyViewed() {
    return getItem('recently_viewed', []);
}

export function addRecentlyViewed(mangaId, mangaData = {}) {
    const list = getRecentlyViewed();
    const idx = list.findIndex(item => item.id === mangaId);
    const entry = { id: mangaId, title: mangaData.title || '', coverUrl: mangaData.coverUrl || '', viewed: new Date().toISOString() };
    if (idx >= 0) list.splice(idx, 1);
    list.unshift(entry);
    if (list.length > 20) list.length = 20;
    setItem('recently_viewed', list);
}

export function getReadingProgress() {
    return getItem('reading_progress', {});
}

export function saveReadingProgress(progress) {
    setItem('reading_progress', progress);
}

export function updateReadingProgress(mangaId, chapterId, page, extra = {}) {
    const progress = getReadingProgress();
    progress[mangaId] = { chapter_id: chapterId, page, updated: new Date().toISOString(), ...extra };
    saveReadingProgress(progress);
}

export function getReadingProgressForManga(mangaId) {
    return getReadingProgress()[mangaId] || null;
}

export function getPreferences() {
    return getItem('preferences', {
        theme: 'default',
        design_style: 'normal',
        accent_color: '#e91e63',
        reading_direction: 'ltr',
        image_scaling: 'width',
        auto_advance: true,
        show_nsfw: false
    });
}

export function savePreferences(preferences) {
    setItem('preferences', preferences);
}

export function exportAllData() {
    return {
        collections: getCollections(),
        progress: getReadingProgress(),
        preferences: getPreferences(),
        exported_at: new Date().toISOString(),
        version: '2.1.0'
    };
}

export function importAllData(data) {
    try {
        if (data.collections) saveCollections(data.collections);
        if (data.progress) saveReadingProgress(data.progress);
        if (data.preferences) savePreferences(data.preferences);
        if (data.recently_viewed) setItem('recently_viewed', data.recently_viewed);
        return true;
    } catch {
        return false;
    }
}
