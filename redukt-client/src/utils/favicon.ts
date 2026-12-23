// Favicon in der aktuellen Akzentfarbe (--color-primary nach data-accent).
// Statisches public/favicon.svg bleibt Fallback für Crawler/Manifest.
export const syncFavicon = () => {
    const fill = getComputedStyle(document.documentElement)
        .getPropertyValue('--color-primary')
        .trim();
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!fill || !link) return;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${fill}"/><path fill="#0e0f0c" fill-rule="evenodd" d="M18 14h19a10.5 10.5 0 0 1 0 21H25v13.5a1.5 1.5 0 0 1-1.5 1.5H18a1.5 1.5 0 0 1-1.5-1.5v-33A1.5 1.5 0 0 1 18 14Zm7 7.2v6.6h8.7a3.3 3.3 0 0 0 0-6.6H25Z"/><path fill="#0e0f0c" d="M28 37.4h9.8L47.5 50h-9.8L28 37.4Z"/></svg>`;
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
