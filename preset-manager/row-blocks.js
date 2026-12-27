export function rowBlocks(rows, height, phoneHeight = 0) {
    if (!document.getElementById('zero-preset-manager-panel')?.classList.contains('zero-pc'))
        height = phoneHeight;
    if (rows.length < 6 || !height) {
        return rows.join('');
    }
    const blocks = [];
    const size = rows.length <= 18 ? rows.length : 12;
    for (let i = 0; i < rows.length; i += size) {
        const part = rows.slice(i, i + size);
        blocks.push('<div class="zero-row-block" style="contain-intrinsic-block-size:auto ' +
            height * part.length + 'px">' + part.join('') + '</div>');
    }
    return blocks.join('');
}
