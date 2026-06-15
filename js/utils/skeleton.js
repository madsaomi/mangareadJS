export function skeletonCards(count = 6, columns = 3) {
    return Array.from({ length: count }, () => `
        <div class="skeleton-card-wrapper">
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text short"></div>
        </div>
    `).join('');
}
