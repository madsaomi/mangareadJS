export function renderGenreSidebar() {
    const sidebar = document.getElementById('genre-sidebar');
    sidebar.innerHTML = `
        <div class="sidebar-header">
            <h2>Genres</h2>
            <button class="sidebar-close" id="sidebar-close" aria-label="Close genre sidebar">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
        <div class="sidebar-body">
            <div class="genre-filters" role="tablist">
                <button class="filter-tab active" data-filter="include" role="tab" aria-selected="true">Include</button>
                <button class="filter-tab" data-filter="exclude" role="tab" aria-selected="false">Exclude</button>
            </div>
            <div class="genre-search">
                <input type="text" id="genre-search-input" placeholder="Search genres..." aria-label="Search genres">
            </div>
            <div class="genre-list" id="genre-list" role="listbox">
                <div class="empty-state"><p>Loading genres...</p></div>
            </div>
        </div>
        <div class="sidebar-footer">
            <span class="selected-count" id="selected-count">0 selected</span>
            <div class="sidebar-actions">
                <button class="btn btn-secondary btn-sm" id="clear-genres">Clear All</button>
                <button class="btn btn-primary btn-sm" id="apply-genres">Apply</button>
            </div>
        </div>
    `;

    document.getElementById('sidebar-close').addEventListener('click', closeSidebar);
}

export function populateGenreList(genres, filterState = { tags: [], excluded_tags: [] }) {
    const genreList = document.getElementById('genre-list');
    if (!genreList) return;

    const filterMode = document.querySelector('.filter-tab.active')?.getAttribute('data-filter') || 'include';

    genreList.innerHTML = genres.map(genre => {
        const id = genre.id;
        const name = genre.attributes?.name?.en || genre.id;
        const isIncluded = filterState.tags.includes(id);
        const isExcluded = filterState.excluded_tags.includes(id);
        const checked = isIncluded || isExcluded;
        const excludedClass = isExcluded && filterMode === 'include' ? 'excluded' : '';
        return `
            <label class="genre-item ${excludedClass}">
                <input type="checkbox" class="genre-checkbox" value="${id}" ${checked ? 'checked' : ''} role="option">
                <span class="check-box"></span>
                <span class="genre-name">${name}</span>
            </label>
        `;
    }).join('');

    updateGenreCheckboxes(filterState, filterMode);
}

export function updateGenreCheckboxes(filterState, filterMode) {
    document.querySelectorAll('.genre-checkbox').forEach(cb => {
        const id = cb.value;
        const isIncluded = filterState.tags.includes(id);
        const isExcluded = filterState.excluded_tags.includes(id);
        if (filterMode === 'include') cb.checked = isIncluded;
        else cb.checked = isExcluded;
        const item = cb.closest('.genre-item');
        if (item) {
            item.classList.toggle('excluded', isExcluded && filterMode === 'include');
        }
    });
    updateSelectedCount(filterState);
}

function updateSelectedCount(filterState) {
    const el = document.getElementById('selected-count');
    if (!el) return;
    const count = (filterState.tags?.length || 0) + (filterState.excluded_tags?.length || 0);
    el.textContent = count === 0 ? 'No genres selected' : `${count} genre${count !== 1 ? 's' : ''} selected`;
}

export function openSidebar() {
    const sidebar = document.getElementById('genre-sidebar');
    sidebar.classList.add('active');
}

export function closeSidebar() {
    const sidebar = document.getElementById('genre-sidebar');
    sidebar.classList.remove('active');
}
