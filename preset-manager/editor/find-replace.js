import { T as __xT } from "../../textTable.js?v=1.2.0";
export function literalMatches(text, needle) {
    if (!needle)
        return [];
    const positions = [];
    for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length))
        positions.push(at);
    return positions;
}
function revealSelection(textarea, at) {
    const style = getComputedStyle(textarea);
    const mirror = document.createElement('div');
    for (const prop of ['font', 'lineHeight', 'letterSpacing', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak', 'direction', 'padding']) {
        mirror.style[prop] = style[prop];
    }
    Object.assign(mirror.style, {
        position: 'fixed', visibility: 'hidden', pointerEvents: 'none',
        inset: '0 auto auto 0', boxSizing: 'border-box', width: textarea.clientWidth + 'px',
    });
    const mark = document.createElement('span');
    mark.textContent = __xT("FI3");
    mirror.append(textarea.value.slice(0, at), mark, textarea.value.slice(at));
    document.body.append(mirror);
    try {
        const y = mark.getBoundingClientRect().top - mirror.getBoundingClientRect().top;
        const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize);
        if (y < textarea.scrollTop || y + line > textarea.scrollTop + textarea.clientHeight) {
            textarea.scrollTop = Math.max(0, y - textarea.clientHeight / 2);
        }
    }
    finally {
        mirror.remove();
    }
}
export function mountFindReplace(panel, textarea) {
    const query = panel.querySelector('[data-quick-find]');
    const replacement = panel.querySelector('[data-quick-replacement]');
    const status = panel.querySelector('output');
    const note = panel.querySelector('[data-quick-find-note]');
    const defaultNote = note.textContent;
    const buttons = [...panel.querySelectorAll('[data-quick-find-action]')];
    let lastDraft, lastNeedle, matches = [], current = -1, timer;
    const refresh = () => {
        const draft = textarea.value, needle = query.value;
        if (draft === lastDraft && needle === lastNeedle)
            return;
        lastDraft = draft;
        lastNeedle = needle;
        matches = literalMatches(draft, needle);
        current = -1;
    };
    const show = (message = '') => {
        status.textContent = !query.value ? __xT("OH3") : !matches.length ? __xT("KF4Ollus") : current < 0 ? matches.length + __xT("VoVV_uPNUkA") : (current + 1) + ' / ' + matches.length;
        note.textContent = message || defaultNote;
        buttons.forEach(button => { button.disabled = !matches.length; });
    };
    const schedule = () => {
        if (!panel.open)
            return;
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (!panel.isConnected || !panel.open)
                return;
            refresh();
            show();
        }, 80);
    };
    const select = index => {
        current = index;
        const at = matches[index];
        textarea.focus({ preventScroll: true });
        textarea.setSelectionRange(at, at + query.value.length);
        revealSelection(textarea, at);
        show();
    };
    const navigate = backwards => {
        refresh();
        if (!matches.length)
            return show();
        if (current < 0) {
            if (backwards) {
                const index = matches.findLastIndex(at => at < textarea.selectionStart);
                select(index < 0 ? matches.length - 1 : index);
            }
            else {
                const index = matches.findIndex(at => at >= textarea.selectionStart);
                select(index < 0 ? 0 : index);
            }
            return;
        }
        select((current + (backwards ? -1 : 1) + matches.length) % matches.length);
    };
    panel.addEventListener('toggle', () => { if (panel.open) {
        refresh();
        show();
    }
    else
        clearTimeout(timer); });
    query.addEventListener('input', schedule);
    textarea.addEventListener('input', schedule);
    textarea.addEventListener('click', () => { current = -1; if (panel.open)
        show(); });
    query.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing)
            return;
        event.preventDefault();
        navigate(event.shiftKey);
    });
    panel.addEventListener('click', event => {
        const action = event.target.closest('[data-quick-find-action]')?.dataset.quickFindAction;
        if (!action)
            return;
        if (action === 'previous' || action === 'next')
            return navigate(action === 'previous');
        refresh();
        if (!matches.length)
            return show();
        const count = matches.length;
        const text = replacement.value;
        if (action === 'all') {
            textarea.value = textarea.value.split(query.value).join(text);
        }
        else {
            const cursorMatch = current >= 0 ? current : matches.findIndex(at => at >= textarea.selectionStart);
            const at = matches[cursorMatch < 0 ? 0 : cursorMatch];
            textarea.setRangeText(text, at, at + query.value.length, 'end');
        }
        refresh();
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        clearTimeout(timer);
        show(action === 'all' ? __xT("IT8oC-ORkZz") + count + __xT("2QrPyhBdesrQk5k_") : __xT("3Ozq5Wm5F0g3NQTX8V5fBZ-GTjZsU0"));
    });
}
