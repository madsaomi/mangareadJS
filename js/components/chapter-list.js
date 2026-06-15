import { getMangaTitle } from '../utils/helpers.js';

export function renderChapterList(chapters, mangaId, currentChapterId = null) {
    if (!chapters || chapters.length === 0) {
        return '<div class="empty-state"><p>No chapters available</p></div>';
    }

    const sorted = [...chapters].sort((a, b) => {
        const aChap = parseFloat(a.attributes?.chapter) || 0;
        const bChap = parseFloat(b.attributes?.chapter) || 0;
        return bChap - aChap;
    });

    let lastVolume = null;
    let html = '';
    const volChapters = {};

    sorted.forEach(ch => {
        const v = ch.attributes?.volume;
        if (v) {
            if (!volChapters[v]) volChapters[v] = [];
            volChapters[v].push(ch);
        } else {
            if (!volChapters['_none']) volChapters['_none'] = [];
            volChapters['_none'].push(ch);
        }
    });

    Object.entries(volChapters).forEach(([vol, chs]) => {
        if (vol !== '_none') {
            html += `<div class="volume-group">
                <div class="volume-header" data-volume="${vol}">
                    <button class="volume-toggle" aria-expanded="true">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </button>
                    <span>Volume ${vol}</span>
                    <span class="volume-count">${chs.length}</span>
                </div>
                <div class="volume-chapters">`;
        }
        chs.forEach(ch => {
            const attrs = ch.attributes || {};
            const volPrefix = attrs.volume ? `Vol. ${attrs.volume} ` : '';
            const chap = attrs.chapter ? `Ch. ${attrs.chapter}` : 'Ch. ?';
            const isCurrent = ch.id === currentChapterId;
            html += `
                <a href="/read/${ch.id}" class="chapter-item ${isCurrent ? 'current' : ''}" data-link role="listitem" ${isCurrent ? 'aria-current="page"' : ''}>
                    <div class="chapter-info">
                        <span class="chapter-label">${volPrefix}${chap}</span>
                        ${attrs.title ? `<span class="chapter-title">${attrs.title}</span>` : ''}
                    </div>
                    <div class="chapter-meta">
                        <span class="chapter-pages">${attrs.pages || 0} pages</span>
                        <span class="chapter-lang">${(attrs.translatedLanguage || 'en').toUpperCase()}</span>
                    </div>
                </a>`;
        });
        if (vol !== '_none') {
            html += `</div></div>`;
        }
    });

    return `
        <div class="chapter-list" role="list">${html}</div>
    `;
}

export function renderReaderChapterList(chapters, currentChapterId, mangaId) {
    if (!chapters || chapters.length === 0) return '';

    const sorted = [...chapters].sort((a, b) => {
        const aChap = parseFloat(a.attributes?.chapter) || 0;
        const bChap = parseFloat(b.attributes?.chapter) || 0;
        return bChap - aChap;
    });

    const volChapters = {};
    sorted.forEach(ch => {
        const v = ch.attributes?.volume;
        if (v) {
            if (!volChapters[v]) volChapters[v] = [];
            volChapters[v].push(ch);
        } else {
            if (!volChapters['_none']) volChapters['_none'] = [];
            volChapters['_none'].push(ch);
        }
    });

    let html = '';
    Object.entries(volChapters).forEach(([vol, chs]) => {
        if (vol !== '_none') {
            html += `<div class="volume-group">
                <div class="volume-header" data-volume="${vol}">
                    <button class="volume-toggle" aria-expanded="true">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </button>
                    <span>Volume ${vol}</span>
                    <span class="volume-count">${chs.length}</span>
                </div>
                <div class="volume-chapters">`;
        }
        chs.forEach((ch, i) => {
            const attrs = ch.attributes || {};
            const volPrefix = attrs.volume ? `Vol. ${attrs.volume} ` : '';
            const chap = attrs.chapter ? `Ch. ${attrs.chapter}` : 'Ch. ?';
            const isCurrent = ch.id === currentChapterId;
            html += `
                <a href="/read/${ch.id}" class="chapter-list-item ${isCurrent ? 'current' : ''}" data-link data-chapter-index="${i}">
                    <div>
                        <span class="chapter-num">${volPrefix}${chap}</span>
                        ${attrs.title ? `<span class="chapter-title">${attrs.title}</span>` : ''}
                    </div>
                    <span class="chapter-pages">${attrs.pages || 0}p</span>
                </a>`;
        });
        if (vol !== '_none') {
            html += `</div></div>`;
        }
    });
    return html;
}
