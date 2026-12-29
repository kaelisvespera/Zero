import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
export function showContentCompareModal(sourceP, targetP, host, signal) {
    if (!host || signal.aborted)
        return;
    host.querySelector('#zero-compare-modal')?.dismiss?.();
    const compareBox = h('div', {
        id: 'zero-compare-modal',
        class: 'zero-compare-overlay'
    });
    compareBox.style.setProperty('position', 'fixed', 'important');
    compareBox.style.setProperty('inset', '0', 'important');
    compareBox.style.setProperty('width', '100vw', 'important');
    compareBox.style.setProperty('height', '100vh', 'important');
    compareBox.style.setProperty('z-index', '60000', 'important');
    compareBox.style.setProperty('pointer-events', 'auto', 'important');
    compareBox.style.setProperty('background', 'rgba(0, 0, 0, 0.7)', 'important');
    compareBox.style.setProperty('backdrop-filter', 'blur(3px)');
    compareBox.style.setProperty('display', 'flex', 'important');
    compareBox.style.setProperty('align-items', 'center', 'important');
    compareBox.style.setProperty('justify-content', 'center', 'important');
    compareBox.style.setProperty('padding', '16px', 'important');
    compareBox.style.setProperty('box-sizing', 'border-box', 'important');
    compareBox.style.setProperty('overflow-y', 'auto', 'important');
    let handleCompareKeyDown = null;
    const closeCompareModal = () => {
        signal.removeEventListener('abort', closeCompareModal);
        if (handleCompareKeyDown)
            document.removeEventListener('keydown', handleCompareKeyDown);
        compareBox.remove();
    };
    handleCompareKeyDown = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            closeCompareModal();
        }
    };
    document.addEventListener('keydown', handleCompareKeyDown);
    compareBox.dismiss = closeCompareModal;
    signal.addEventListener('abort', closeCompareModal, { once: true });
    const header = h('div', {
        style: 'display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); flex-shrink: 0;'
    }, h('div', { style: 'font-size: 14px; font-weight: bold; color: var(--SmartThemeBodyColor, #ddd); display: flex; align-items: center; gap: 8px;' }, h('i', { class: 'fa-solid fa-code-compare', style: 'color: var(--SmartThemeQuoteColor, #7b8cde);' }), h('span', { text: __xT("N3GI57Up7mw4ozQ_") })), h('button', {
        class: 'zero-close-btn interactable',
        title: __xT("TkLutbKsW1to7w-2HBwnhK"),
        style: 'background: transparent; border: none; color: inherit; cursor: pointer; font-size: 18px; opacity: 0.7; padding: 4px 8px; border-radius: 4px; display: flex; align-items: center; justify-content: center;',
        onclick: (e) => {
            e.stopPropagation();
            closeCompareModal();
        }
    }, h('i', { class: 'fa-solid fa-xmark' })));
    const content = h('div', {
        class: 'zero-confirm-box',
        style: 'width: 94%; max-width: 680px; height: min(80vh, 680px); max-height: calc(100vh - 32px); margin: auto; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; box-shadow: 0 16px 48px rgba(0,0,0,0.6); border-radius: 12px; padding: 0;'
    }, header, h('div', { style: 'display: flex; flex-direction: column; gap: 12px; flex: 1; min-height: 0; overflow: hidden; padding: 14px 16px;' }, h('div', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;' }, h('div', { style: 'font-weight: bold; margin-bottom: 4px; font-size:12px; color: var(--SmartThemeEmColor);', text: `${__xT("Pgo_85UAsPfQWM6QXCKWrsuZ2BK")}${sourceP.name || sourceP.identifier}` }), h('textarea', { readonly: true, class: 'zero-input', style: 'flex: 1; resize: none; font-family: monospace; font-size: 10px; padding: 8px; background: rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.06); border-radius: 4px;', text: sourceP.content || '' })), h('div', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;' }, h('div', { style: 'font-weight: bold; margin-bottom: 4px; font-size:12px; color: var(--SmartThemeEmColor);', text: `${__xT("i-LtdZFIh02FQa7G5pB9pZsbU1gujz")}${targetP.name || targetP.identifier}` }), h('textarea', { readonly: true, class: 'zero-input', style: 'flex: 1; resize: none; font-family: monospace; font-size: 10px; padding: 8px; background: rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.06); border-radius: 4px;', text: targetP.content || '' }))), h('div', { class: 'zero-confirm-btns', style: 'display: flex; justify-content: flex-end; padding: 10px 16px; border-top: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); background: rgba(0,0,0,0.08); flex-shrink: 0;' }, h('button', { class: 'zero-btn primary', text: __xT("rRFqj0"), onclick: (e) => { e.stopPropagation(); closeCompareModal(); } })));
    compareBox.appendChild(content);
    compareBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    compareBox.addEventListener('click', (e) => {
        if (e.target === compareBox) {
            e.stopPropagation();
            closeCompareModal();
        }
    });
    host.appendChild(compareBox);
}
