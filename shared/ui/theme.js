export function syncTheme() {
    try {
        if (window.parent && window.parent !== window) {
            document.documentElement.setAttribute('style', window.parent.document.documentElement.getAttribute('style'));
        }
    }
    catch (e) {
        console.warn('[Zero] Failed to sync theme variables:', e);
    }
}
