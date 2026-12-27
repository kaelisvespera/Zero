export const onPhone = modal => modal?.dataset.snapshotLayout === 'phone';
export function desktopHeader(header, select, search, controls, mode, close) {
    header.append(select);
    if (mode)
        header.append(mode);
    header.append(...controls, search, close);
}
export function phoneHeader(header, select, search, controls, close) {
    header.append(select, ...controls, search, close);
}
export function desktopSelection(header, bar) {
    header.append(bar);
}
export function phoneSelection(modal, bar) {
    modal.append(bar);
}
export function bindSnapshotViewport(modal, overlay) {
    if (!onPhone(modal))
        return;
    const viewport = window.visualViewport;
    function fit() {
        const height = Math.round(viewport?.height ?? innerHeight);
        const top = Math.round(viewport?.offsetTop ?? 0);
        overlay.style.top = top + 'px';
        overlay.style.height = height + 'px';
        modal.style.setProperty('--snapshot-visible-height', height + 'px');
        modal.classList.toggle('zero-short', height <= 525);
    }
    const source = viewport || window;
    source.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    fit();
    return () => {
        source.removeEventListener('resize', fit);
        viewport?.removeEventListener('scroll', fit);
        modal.classList.remove('zero-short');
        modal.style.removeProperty('--snapshot-visible-height');
    };
}
