import { T as __xT } from "../../textTable.js?v=1.2.0";
import { touchLayout, syncTouchLayout } from "../../shared/pickers/touch.js?v=1.2.0";
import { initLayout, applySize } from "./layout.js?v=1.2.0";
import { WindowManager } from "../../shared/layout/window.js?v=1.2.0";
const byId = id => document.getElementById(id);
const button = (id, label) => `<button type="button" class="z-btn" id="${id}">${label}</button>`;
function windowMenu(panel) {
    const toggle = byId('zero-window-mode-btn');
    const menu = document.createElement('section');
    menu.id = 'zero-window-options';
    menu.hidden = true;
    panel.append(menu);
    toggle.addEventListener('click', e => {
        if (!panel.classList.contains('zero-pc'))
            return;
        e.stopPropagation();
        const { mode, floating, dockedWidth } = WindowManager.getSettings();
        const modes = { fullscreen: __xT("vNhBE2"), floating: __xT("a0xmc8qP"), docked_left: __xT("jTnCKRvj__Z"), docked_right: __xT("IaaCKRvj__Z") };
        menu.innerHTML = Object.entries(modes).map(([k, v]) => `<button class="z-btn" data-mode="${k}" aria-pressed="${mode === k}">${v}</button>`).join('') + `${__xT("9TSvzeCkDRLOEFNQ5Yu_fDuRsmI26YaectibtPrULPPEkUlVyBI_hEWSwsE_Ek3xO5_ZbsTTXsMGRdnKP58hDVNKLH8CRvKxJKK5EF6TZhgZIvG-JxHY6DdNHPYFOaZv")}${parseInt(mode.startsWith('docked') ? dockedWidth : floating?.width) || 880}${__xT("tBvWtxfhB0sR2vViJidKtOmrMB5GmHjveMFmPI3kabQ0kPi0mAdPBM2o83zVI7hcueaCuzMK4gDvv6v6w3Qgu3xTeG3_eZ7ApYmyAmNOg_zTkNMZPrvc61SRzk0uUjQUAMu1QbzgJCmw4FH_ueBlPuFCNkW95CLHniQ78OqtVo3ppeyuhEI6m0")}${parseInt(floating?.height) || 680}" ${mode.startsWith('docked') ? 'disabled' : ''}></label>
         <button class="z-btn" id="z-apply-size">${mode.startsWith('docked') ? __xT("BVPddafMOXdgzgHK") : __xT("MdD4VuZwJg9f-2dUV4c")}${__xT("85cKOlDIFImYGDiyI1rTCOyEKNjF0ezHP85fWfyT6cnNjH4PNvC1neRtw0Kub6BcEvNV6pzW9IFSpg-ZAgOXnKfPpijFjAWyG4NPEy3uw9lgJ8HPP4nm2VZssy5tKFZ2YfAVn8zG6SWEMcZePPo1nwd2HHFu5USEkjW")}`;
        menu.hidden = false;
        menu.style.top = panel.querySelector('[data-tools]').getBoundingClientRect().top - panel.getBoundingClientRect().top > panel.clientHeight / 2 ? 'auto' : '52px';
        menu.style.bottom = menu.style.top === 'auto' ? '52px' : 'auto';
        menu.onclick = event => {
            const btn = event.target.closest('button');
            if (!btn)
                return;
            if (btn.id === 'pc-go-size') {
                if (!panel.querySelector('.zero-tab-link[data-tab=settings].active'))
                    panel.querySelector('[data-tab=settings]').click();
                panel.dispatchEvent(new Event('zero-window-settings'));
            }
            else if (btn.dataset.mode)
                $('#zero-setting-window-mode-select').val(btn.dataset.mode).trigger('change');
            else {
                const [w, h] = Array.from(menu.querySelectorAll('input'), el => el.valueAsNumber);
                applySize(mode, w, h);
            }
            menu.hidden = true;
        };
    });
}
let styles, activeLink;
export function removeDesktopStyles() {
    activeLink?.remove();
    activeLink = styles = null;
}
export function prepareDesktopStyles() {
    if (styles)
        return styles;
    const link = document.createElement('link');
    activeLink = link;
    link.rel = 'stylesheet';
    link.href = new URL('../../styles/desktop/index.css?v=1.2.0', import.meta.url).href;
    styles = new Promise(resolve => {
        link.onload = () => resolve(true);
        link.onerror = () => {
            link.remove();
            styles = null;
            resolve(false);
        };
    });
    document.head.append(link);
    return styles;
}
export function initDesktop(panel, navigation) {
    const mq = matchMedia('(min-width: 800px)');
    const desktop = () => {
        const enabled = !touchLayout();
        panel.classList.toggle('zero-pc', enabled);
        panel.classList.toggle('zm-mobile', !enabled);
        panel.dispatchEvent(new Event('zero-layout'));
        if (!enabled && byId('zero-window-options'))
            byId('zero-window-options').hidden = true;
    };
    desktop();
    mq.addEventListener('change', desktop, { signal: navigation.signal });
    windowMenu(panel);
    byId('zero-history-undo').insertAdjacentHTML('beforebegin', button('zero-upgrade-btn', __xT("ekOXCwsq-Yb")));
    byId('zero-window-mode-btn').insertAdjacentHTML('beforebegin', button('zero-page-tools', ''));
    initLayout(panel, navigation);
    const actions = panel.querySelector('.pc-tools');
    actions.prepend(panel.querySelector('.pc-brand').cloneNode(true));
    const tools = byId('zero-page-tools');
    tools.className = 'zero-icon-btn z8-tools';
    tools.type = 'button';
    tools.dataset.tools = '';
    tools.title = __xT("Gk29sK");
    tools.setAttribute('aria-label', __xT("Gk29sK"));
    tools.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
    tools.onclick = () => panel.overview?.page?.tools();
    byId('zero-upgrade-btn').onclick = async () => (await import("../migration/dialog.js?v=1.2.0")).openMigration();
    syncTouchLayout(panel);
    panel.addEventListener('zero-layout', () => syncTouchLayout(panel));
}
