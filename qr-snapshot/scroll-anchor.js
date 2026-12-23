export function anchorRow(row) {
    const pane = row.closest('#stitch-list,#stitch-peek-body,#contrast-list,#regex-list,.zero-content,.zm-list');
    if (!pane)
        return () => { };
    const bounds = pane.getBoundingClientRect();
    const before = row.getBoundingClientRect();
    if (!before.height || before.bottom <= bounds.top || before.top >= bounds.bottom)
        return () => { };
    const y = Math.max(before.top, bounds.top + pane.clientTop);
    return () => {
        if (!row.isConnected)
            return;
        const delta = row.getBoundingClientRect().top - y;
        if (Math.abs(delta) >= 1)
            pane.scrollTop += delta;
    };
}
