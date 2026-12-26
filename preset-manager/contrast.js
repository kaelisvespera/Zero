import { T as __xT } from "../textTable.js?v=1.1.22";
import { getPresetPrompts, escapeHtml, debounce, savePresetWithoutRegexToast, syncBoundRegexOnPromptToggle } from "./utils.js?v=1.1.22";
import { overlayParent } from "./layers.js?v=1.1.22";
import { touchLayout } from "./touch-picker.js?v=1.1.22";
import { createPickers, popupChoices } from "./migration-picker.js?v=1.1.22";
import { rowBlocks } from "./row-blocks.js?v=1.1.22";
import { openQuickEditor } from "./editor.js?v=1.1.22";
import { scopeBar, glyph } from "./catalog.js?v=1.1.22";
import { groupComparison } from "./result-groups.js?v=1.1.22";
import { textDiff } from "./text-diff.js?v=1.1.22";
import { prepareDiff, attachDiff, renderDiffRows, previews } from "./pc-work.js?v=1.1.22";
import { GroupManager, zeroTranslate, HistoryManager, getStringSimilarityFromInfos, getBigrams } from "../qr-snapshot/state.js?v=1.1.22";
import { highlightText as highlightTextUtil } from "../qr-snapshot/search-util.js?v=1.1.22";
let isRestoringContrastScroll = false;
function phoneCompare(list) {
    if (list.phoneCompare)
        return list.phoneCompare;
    const search = document.getElementById('contrast-search-container');
    const field = document.getElementById('contrast-search-input');
    field.placeholder = __xT("L619Y9sf0LFHnSPW");
    field.classList.add('zc-search');
    const toggle = document.getElementById('contrast-search-toggle');
    toggle.title = __xT("vxL0rkvFgm6MFbpx");
    toggle.setAttribute('aria-label', __xT("vxL0rkvFgm6MFbpx"));
    toggle.setAttribute('aria-expanded', 'false');
    const scopes = scopeBar([['all', __xT("vNFnf2")], ['changed', __xT("2i5mAbto")], ['same', __xT("83wYW2")]], () => {
        if (localStorage.getItem('zero_contrast_diff_only') === 'true') {
            localStorage.setItem('zero_contrast_diff_only', 'false');
            const diff = document.getElementById('contrast-diff-only-toggle');
            diff.setAttribute('aria-pressed', 'false');
            diff.style.removeProperty('background');
            diff.style.removeProperty('color');
            diff.style.removeProperty('border-color');
        }
        list.filterPhone?.();
    });
    scopes.classList.add('zc-diff-scopes');
    search.before(scopes);
    const foot = document.createElement('div');
    foot.className = 'zc-compare-foot';
    foot.innerHTML = __xT("pm7R_Dh_4nECdR-YckxBGhC-AFzjnfFQ6sM2rfDNgDLMsRCzU_a6IwJvd7d_D2iRhwev7R5XBFykMYkJBbfwJkDYJwbBMPWT7_dH8pxumk_C5D5hRY6jidRJYtxs0Yi7n6FDV2gR4qfP08bYgljkYR2ZckBkT-d5MClQKy56ZyZS95Mp_PdpWiioZhG6Y7OkE2F1jtjQpKXF-vwP43h90-5W7KdFgqh3AvAGfBEAlBIT_7PKDEZ8mppDwThPZsaW5LfV0Xibpo6X8z");
    list.after(foot);
    const [choose, preview] = foot.children;
    const update = n => {
        choose.textContent = __xT("2idx-_lT") + n + __xT("3Fx08Tll") + (n ? __xT("OkjP-z") : __xT("vNp5f2"));
        preview.disabled = !n;
    };
    update(0);
    return list.phoneCompare = { scopes, choose, preview, update };
}
export function initScroll() {
    const saveScrollDebounced = debounce((scrollTop) => {
        const nameA = $('#contrast-preset-a').val();
        const nameB = $('#contrast-preset-b').val();
        const sub = $('.zero-sub-tab.active').data('sub') || 'matched';
        if (nameA || nameB) {
            localStorage.setItem(`zero_scroll_contrast_${nameA}_${nameB}_${sub}`, scrollTop);
        }
    }, 150);
    $('#contrast-list').off('scroll.zero-contrast').on('scroll.zero-contrast', function () {
        if (isRestoringContrastScroll)
            return;
        saveScrollDebounced($(this).scrollTop());
    });
}
export function restoreScroll() {
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    const sub = $('.zero-sub-tab.active').data('sub') || 'matched';
    if (nameA || nameB) {
        const savedScroll = localStorage.getItem(`zero_scroll_contrast_${nameA}_${nameB}_${sub}`) || 0;
        const $list = $('#contrast-list');
        isRestoringContrastScroll = true;
        $list.scrollTop(savedScroll);
        setTimeout(() => {
            isRestoringContrastScroll = false;
        }, 50);
    }
}
function getPromptGroupName(presetName, identifier) {
    if (!presetName || !identifier)
        return __xT("NKklG9u4");
    const groups = GroupManager.get(presetName);
    const group = groups.find(g => g.ids.includes(identifier));
    return group ? group.name : __xT("NKklG9u4");
}
function hasPromptDifference(pA, pB, nameA, nameB) {
    if (!pA || !pB)
        return false;
    const contentDiff = (pA.content || '') !== (pB.content || '');
    const nameDiff = (pA.name || '') !== (pB.name || '');
    const roleDiff = (pA.role || 'system') !== (pB.role || 'system');
    const posDiff = (pA.injection_position ?? 0) !== (pB.injection_position ?? 0);
    const depthDiff = (pA.injection_depth ?? 4) !== (pB.injection_depth ?? 4);
    const orderDiff = (pA.injection_order ?? 100) !== (pB.injection_order ?? 100);
    const forbidDiff = (pA.forbid_overrides ?? false) !== (pB.forbid_overrides ?? false);
    return contentDiff || nameDiff || roleDiff || posDiff || depthDiff || orderDiff || forbidDiff;
}
function getPropValues(p, presetName) {
    if (!p)
        return {
            name: '--',
            group: '--',
            role: '--',
            position: '--',
            depth: '--',
            order: '--',
            forbid: '--'
        };
    return {
        name: p.name || p.identifier || __xT("NKAroly-"),
        group: getPromptGroupName(presetName, p.identifier),
        role: p.role || 'system',
        position: p.injection_position === 1 ? __xT("y3GmFVMW7EInSrxhrykCvhWNP-v5wk06M4r") : __xT("RbGWFWeWXCIlSdBhrokCvhWNP-vJYk06M4r"),
        depth: String(p.injection_depth ?? 4),
        order: String(p.injection_order ?? 100),
        forbid: p.forbid_overrides ? __xT("mfc") : __xT("HCA")
    };
}
export async function showManualLinksManager() {
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    const key = `${nameA}::${nameB}`;
    const pairLinks = links[key] || {};
    const pc = !!document.querySelector('.zero-pc #contrast-list');
    if (!nameA || !nameB || nameA === nameB)
        return toastr.info(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    if (!pc && Object.keys(pairLinks).length === 0) {
        toastr.info(__xT("ROmKyNQ2RyeTEJd2fbXhtZ4A4Rbs7OllzZK"));
        return;
    }
    const promptsA = await getPresetPrompts(nameA);
    const promptsB = await getPresetPrompts(nameB);
    const rows = Object.entries(pairLinks).map(([idA, idB]) => {
        const pA = promptsA.find(p => p.identifier === idA);
        const pB = promptsB.find(p => p.identifier === idB);
        const nameA_str = pA ? (pA.name || pA.identifier) : idA;
        const nameB_str = pB ? (pB.name || pB.identifier) : idB;
        return `
            <div style="display: flex; align-items: center; gap: 10px; padding: 8px; background: rgba(255,255,255,0.03); border-radius: 6px; margin-bottom: 4px; font-size: 12px;">
                <div style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(nameA_str)}</div>
                <i class="fa-solid fa-arrow-right" style="opacity: 0.3;"></i>
                <div style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(nameB_str)}</div>
                <div class="delete-link interactable" data-ida="${escapeHtml(idA)}" style="cursor: pointer; opacity: 0.5; padding: 4px;"><i class="fa-solid fa-xmark"></i></div>
            </div>
        `;
    }).join('');
    const html = `${__xT("6ko2ya6hJgFVuATAs7efArAvifcgxW7yKir8ZPJQo8lLoTfymPzz6jfUiFzyNsc02Zs4RwsXvzA-H3Tofhh6TR_MTJtkl_qPt4ey7B2HUFfQaH5-_13bJymw-qsQfiVsJDxyJZld7rQ0dAiMFKZCdfQmuF0aGu6WfuCqyq3VQjcVWCC7jt1SBcN2ufbYbdKyLQqmtq2cIFf8DbKKdJiBctdGbInXcGirCAOtUzfIC0OsL6V3Uz0JdAFVmwAs5gFrV2MPC7PNryt0rP4qyqUyYKl0nSkz0xCZlTPpbwfbj6bOwo4UkW5jnWfq7Bko15l1_xtIJO6yHvGReMtPplXdVnaIP__z8BsNPTv0yndm4BXy5DMp6PR_ouqv5bGzATYiKUqq7fy2SAj2wwnlQTohDnvxu8_WpSVvfZlY6ZM9KFS7lDlCtK9KpGqaA1AXFr8kzaVN930bJcqmCPnu6iiibuNiGJoGqkDgzYBu-PPCYtryKecAu032_BUdEQP36kQhnZoFTjfFSB054TgUaNwRmtXRE1SlSu-D3L-jOGYIaHKls-8oibA5C4KFOcn5wQL3GsSkfX3Zu7rODRaa8G2ZjrASmqkAlwcNbRkcdFtxt-qEhyDafFj81f02uj0pNA5Z7_mm7E4d6TIeYxwqzYLJLrKitI1MbYwfL3b7kIpXTiKSn6P0_mTtky07w4BPCRO8oVpyMzD-w_1HWNo3jBkpcMPfFFqH0POP_4djxoHI21v2r1E4q1IlqfCf-xtKmb2qpVmgT11O1UMifoDrsAwBHd78zUlRkqF71IIUWczfxuqPE8tvbcbSuZbV8JCX6_PQFi9S4bZCPdqzuEozlUHJqgy5IYNwwC4Mx9jr7MCSrHEWXzvIiiAee40EB_41j_nNV5fOhPTg6JoUBbmS7T0D-IfoKxjPI8rKIPbUEIpDHfGPdbBAoXeYDDjXkJnOfvY8UwcCUw4fN0K-y1AtGyRBk8bAgnWifYB5DJReRRiHOygJUa8qfWxidY6qgcpOF1a2X0f8XURdlZS7azUYi6nNSkKr4MPiuAdOs9Diijk1ZXtU6Tn7wM3d8LzQu1DigY39pRxqbnwHNb7YXU-wr64R_Dz113NUMoq-prwbv1TvEKO78Lt2R0A9mq3nHIZ1oDOMuZzI5MRCiF57e7M0DVtZOHcFsCIJuvxb5VUxH5qm2QHVki66gjWRJWni_FOlvpkJFtamPzJC6E3JaOHLKhW6ZjuuDHrIqrPb-ONTHJeuGOvckNl_xSjqSBju7AAxHJ_VUxoptPKoykaI0k8WEnLtbBjttkD3wfCRybzvRFOwPnqqH5yFuv0YlWGrQvJ-I7Us6rEYLwhIMPdWmegFFG-olTEHulnlikQCz_NNcBKMWGGvgBrCTb-iuQPoxGiAIXk4wQp_yfHS_5VNzARpc0BFhT8NMKF8Pzvr_QRRH3HB6L_ux2dmJ1KZkzVKCZ44jqY16PBunYmVrMYxnhrgkinGUdCsTPHC6nDXVCHdHIQYklrvM2chK3dQYMcXqiQOGzaWK6-AKhcMKUn1EpH225brKCm_Pw4gwA_Zl1wI1H6Hy8K0j4npbez4lBvetQfa1F6n_ZVJUsmYnGxPvn_X8cuSNwA0Yh12bX1VEbRclw6XkYJ5LTvRcGwSt8Rz5D__V_bFo1qzpKTEdVSkS6G3u3Vk70ko749rpkRjW8X4-HIIU0wqxTwUFyO7IHUByT8P9n19uFJMNDX4P1FDXrS4zGt0Y7iJP2WRIVmmUKdn8pYLrwGf_JXNFLbg8-2yBL-txUkWoYz2iCmF42YpfeTtwRUWTOgSF6vGbWBK-fGDKehzIleBGbG2xxc7UKlTliSPxrdkOEr3ZEmRqXFaZPhAMFCNlexX26AW9X9XH1dj4ChaAdBelt86Iu-2aw5I6BGypKhM8c7nvXT6iL5iCXhQCSneVx_wz7HTVaQnqNORhPzh6KSOS2BDPy7Dz5Lv2sLNOw481Emy12lCuczb2BNMC3xeh-vVDP_yVVRgHbUCTPAs0hBZ8Evy_NCDwteMIhTWPJ6VvTEdXprBkPl7R_rz6p1li8FHxf7YVEm-icKGVcY2tO3Ay0_kuQaLg6tLxd1H1naDkYrf_5ToA_XKnJD7jrcp5k9rjurjPHrH3Ov-nJgUt3Ln6_S6RZiYHGEspTcnG9NazS6M82I91P-AgdebEln93VU1T-phtI5ozsZf39ZbXEHzrL8hnFLZU0PnDMX7YCe76cLSLewpOGzmdXdM7PZd04EJB9vcmkYNknIEo3XySNW2K5oxdJgKO4XkTdLlyUM09IhDEONQbBJK1LrqLYTh6wtvOJAvhIXe7vb-wNrXtlhQqAH27uqO6NUE3mxlIpe3F-1IuKT0W58cYdKmBdQzK8eIdU3DtCV1rvT-5kti7_eTFjIeXtuxTq5wqJ8ccpwLBPZ9mvA0kjiBoQXQ64DTBT0kzW77jnH1VviNBjMfAilwxTInyphXzcS9ZK9IxhN7amhAo5VaLpiMHZDpOHy_7XPUJNoYWfGnZdp9m5xhAyOeN9wW8aGKsB880oFHUJ3TumDrg41svQsdAWnDeTRQpJxcjW3n0OmYVNobCJGmWLyAjKwHNh2hE1OULfMDjIE3nvW942")}${escapeHtml(nameA)}${__xT("3FCRUSlT")}${escapeHtml(nameB)}</div>
                
                <div style="flex: 1; overflow-y: auto; margin-bottom: 20px; min-height: 100px;">
                    ${rows}${__xT("4Jo47xKHcTPWHD7WJB0lukbl5ZyGGzBuPh9Ekki98XZhdyD38DIT08dS2JobHPM8q_1rcldCpdIi92UDDptkErHvsEmwxcBTB6dt9FAwDLCL-dXPFK73PZcr1KmdiiTuxYgu8rvNISlOKqjY9664I-S1Q40VNNp81gDg30kpcW2sQ-eEE7A-vsAs0GhQCQaEDe6Sx4emql3npKk7AjznmSDDI-v0xttbTi105Aec2ebdGlg-WyRgIe_Iu1OO9w_nF2vT_YS7ZGbw4hJO7w0mqEoitDeREQrzKtoM9bOms-RmDYx8DgtBJfmZDAwZrcfOAf-Pe07VEYkv-dd-EKllc6TzDd7wFR_W01SMkx_VNjKgu_TzqBQWY62rlMC8E4JRorWVcx_1TkrugNDYc88ZPp8uisZ3BNnahy5sMw8rMa9JGYO7Y-kNw3NuwdvXTxvBk9kmQuxAUPMt63cddmgykhyos1j8TPWrLwiFksxbq-LfvRovb9MiMwCXdY9__joS9xg-M3FT7H_ukd9SE5DjDJ9xjqacoyLqK8iNClICpdAzzicA6Xz1Df-pd0508b4MP5Tgo1OilDlzHfZHC0L0fWa8MTIvXVGEhjNg8GwFEr3qOOls0dlG788pBE2g62EzoN1KSWzkFRVtS8t_je361VVZaLPNS7tAWIePJtfkpubFfx6iWwRH5ASYEF0uoaJzmVbcPHZ2HdZP03LrMezUThQhcVo_l1HU5A4h2TwCvb4oYA8heJI5TDgHffVC5_leSv8FXFypC934j60bw5AfttVZfyRzIwKZDgjXzmT3Apqf2a-zKQATk9WKckvG_f6-ZuvrRbIDGnuIzuBKTkidu3Igw6nOijMx8OVBVFPozgmU-HjPNmWIc4t14qjv56ssDQVYn0nbOPRCw0QjhDxrEuuRttUGyUgVN8kBOjiwqfG5p3wNawl5BCvd3Vc1WEpF43Ltr_7Fnh10iTjEXwLo6KY930tOtIddHDjSG3CcuvvktLXxG7w5eoX_1iW2oPxf8XUgVvo7VcTEnXbuZ4u0_O4LdZGZ_3Tm85jjx3IJ9aBwv3gefbrAgbE7r3Ga5x6-10YTRPhN0HRB14DJTwaaa9cJ34AVp2_XwSFfCDVh_c56x4g2ihy21dhpzayHhv0Rf8RJS_axi3IF61LsAH8ZBz25zOHVQyddPzi_UZ76mBlPQzPhBUeKHZfqMSu8M8AwrktH2MTQ7QwjZFjD0L2OJsO_Cry33jnN0qiGWgkRwBlh5epceBsOsNWa3jcA5nY3o7DmKfPzmWoXW7PDORcU_q3QqYd8SC4Jz-ECJHcMCzrEqZBw2TgxjNus4HwrGh4o52ArlKMPFpYot7IV4hW8NiisPVkYze414ZTslc8Y7wN1AzTt0-taQXACRs22us2m-QDl3MFDU4aeVA5DbAiq19T4QpcpDvBcAt_O7PoU93ngv0jrg23WiFuHQF2ZEwPVeYzL9Q8zIVMVC9k6W59HFBgLhS6008Ah3tVhdoJkNDnNJW1fk_b4gTz73HY54gJNovDots6ADfYgCezo7W5StOOTGQ5xzWSRP1M28EIUPCXs9LwF0YxBDFnI6fdZ5a8xVAG8ZffV5BCSMNFs7PWPNBjpola5XsC-o28s12tWCbebVuGajDUHcpcFK_dN50C2PHSgXNlDQte39WXFe7P1subIuVn2vMfup03V9o2aeottiLyFDFfSw-xYO__lnBeLSSGC7jVr6X1RUhEN2S7lk2w9un8Axft_ALIEJSmha7kFyEsBIsgUqs2POYdbPiXSqvkAgj3WmxK")}`;
    $(overlayParent()).append(html);
    if (pc) {
        const card = document.querySelector('#links-manager-modal .zero-modal-card');
        card.classList.add('wb-links');
        const pair = document.createElement('div');
        pair.className = 'wb-link-pair';
        for (const [n, entries, label] of [[nameA, promptsA, __xT("KJDGgTWkPcz")], [nameB, promptsB, __xT("KJDGgTWkP1z")]]) {
            const field = document.createElement('label'), select = document.createElement('select');
            const groups = new Map(GroupManager.get(n).flatMap(g => g.ids.map(id => [String(id), g.name])));
            for (const p of entries)
                select.add(new Option((groups.get(String(p.identifier)) || __xT("NKklG9u4")) + ' / ' + (p.name || p.identifier), p.identifier));
            field.append(label, select);
            pair.append(field);
        }
        const help = document.createElement('p');
        help.textContent = __xT("CkaewCdx2xtkcVUkYFa8ltlEndgnxAIF1nJHHpz2qI8mlUrvmIBWIcvgktr");
        card.children[1].after(pair, help);
        if (!Object.keys(pairLinks).length)
            help.nextElementSibling.textContent = __xT("tDHP8RQ4JzeAC2Qk7__1ihdc");
        const add = document.createElement('button');
        add.className = 'z-btn z-primary';
        add.textContent = __xT("hhwI32C0YQtHnSPW");
        card.lastElementChild.append(add);
        popupChoices(card);
        add.onclick = () => {
            const [a, b] = Array.from(pair.querySelectorAll('select'), el => el.value);
            if (!a || !b)
                return toastr.info(__xT("_VQX2hHoi8EHnSPW"));
            HistoryManager.record();
            const next = Object.fromEntries(Object.entries(pairLinks).filter(([x, y]) => x !== a && String(y) !== b));
            links[key] = { ...next, [a]: b };
            localStorage.setItem('zero_manual_links', JSON.stringify(links));
            $('#links-manager-modal').remove();
            performAutoMatch(true);
        };
    }
    $('#links-manager-modal').on('click', function (e) {
        if (e.target.id === 'links-manager-modal') {
            $('#links-manager-modal').remove();
        }
    });
    $('.delete-link').on('click', function () {
        HistoryManager.record();
        const idA = $(this).data('ida');
        delete pairLinks[idA];
        if (Object.keys(pairLinks).length === 0)
            delete links[key];
        else
            links[key] = pairLinks;
        localStorage.setItem('zero_manual_links', JSON.stringify(links));
        $(this).parent().remove();
        if (Object.keys(pairLinks).length === 0)
            $('#links-manager-modal').remove();
        performAutoMatch();
    });
    $('#clear-all-links').on('click', () => {
        HistoryManager.record();
        delete links[key];
        localStorage.setItem('zero_manual_links', JSON.stringify(links));
        $('#links-manager-modal').remove();
        performAutoMatch(true);
    });
    $('#close-links-manager').on('click', () => $('#links-manager-modal').remove());
}
let _contrastCache = {
    key: null,
    matched: null,
    onlyA: null,
    onlyB: null,
    allItems: null,
    manualMatched: null
};
export function clearContrastCache() {
    _contrastCache = { key: null, matched: null, onlyA: null, onlyB: null, allItems: null, manualMatched: null };
}
window.addEventListener('zero-content-updated', () => {
    clearContrastCache();
});
export async function performAutoMatch(forceRefresh = false) {
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    const $list = $('#contrast-list');
    if (nameA === nameB || (!nameA && !nameB)) {
        window.zero_contrast_allItems = [];
        if ($list.closest('.zero-pc').length)
            renderMatchResults([], [], [], []);
        else if ($list.length) {
            const list = $list[0];
            const ui = phoneCompare(list);
            delete list.firstPhoneChoice;
            list.disposeDiffRows?.();
            delete list.filterPhone;
            ui.choose.onclick = ui.preview.onclick = null;
            ui.scopes.counts(0, 0, 0);
            ui.update(0);
            delete $list[0].compareView;
            $list[0].onchange = null;
            $list.html(`<p style="text-align: center; opacity: 0.5; margin-top: 20px;">${nameA ? __xT("4Zpx3RYRkneX3rOGFAFnnpO35VrDbDReP2jAbK") : __xT("VYrnpagyDLvkNeSxJBwjlqox")}</p>`);
        }
        if (nameA)
            toastr.info(__xT("4Zpx3RYRkneX3rOGFAFnnpO35VrDbDReP2jAbK"));
        return;
    }
    const cacheKey = `${nameA}::${nameB}`;
    if (!forceRefresh && _contrastCache.key === cacheKey && _contrastCache.allItems) {
        window.zero_contrast_allItems = _contrastCache.allItems;
        renderMatchResults(_contrastCache.matched, _contrastCache.onlyA, _contrastCache.onlyB, _contrastCache.allItems, _contrastCache.manualMatched);
        restoreScroll();
        return;
    }
    if (!$list[0]?.compareView)
        $list.html(__xT("mKbWebn4bLq-9vVRBnSQfaCaGCAuBr1imIagMNui-fUmfxOxisHeamYmKxRLIS_zFX6jKn8fvMyKJXBsU_9jeZ4JicRIa0cBHqsTCQqSAcp8qjyhIiAIHYqSpcs9O9upe6RU0dAGpt8Pjs_djrPjQgTa7wagRoHEjSrZqySWHaF4gGSKfOxC2n5aENYkPKBoRUjzuccndUjjhbGIkEOdyzKHpfLWZclYa5GyFyhwfaqxKgOjks0I6_MJXXpY4VQfRLUoxz2Emxj"));
    try {
        const promptsA = await getPresetPrompts(nameA);
        const promptsB = await getPresetPrompts(nameB);
        const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
        const keyPair = `${nameA}::${nameB}`;
        const pairLinks = links[keyPair] || {};
        const usedB = new Set();
        const allItems = [];
        const byIdentifier = new Map(promptsB.map(p => [p.identifier, p]));
        const mapBByName = new Map();
        promptsB.forEach(p => {
            const key = (p.name || p.identifier).trim();
            if (!mapBByName.has(key))
                mapBByName.set(key, p);
        });
        const reserved = new Set(Object.values(pairLinks).map(String));
        const unmatchedA = [];
        promptsA.forEach(pA => {
            const idA = pA.identifier;
            let pB = null;
            let type = '';
            if (pairLinks[idA]) {
                const idB = pairLinks[idA];
                pB = byIdentifier.get(idB);
                if (pB)
                    type = 'manual';
            }
            if (!pB && !usedB.has(idA) && !reserved.has(String(idA)) && byIdentifier.has(idA)) {
                pB = byIdentifier.get(idA);
                type = 'matched';
            }
            if (!pB) {
                const key = (pA.name || pA.identifier).trim();
                if (mapBByName.has(key) && !reserved.has(String(mapBByName.get(key).identifier))) {
                    pB = mapBByName.get(key);
                    type = 'matched';
                }
            }
            if (pB) {
                usedB.add(pB.identifier);
                mapBByName.delete((pB.name || pB.identifier).trim());
                allItems.push({ idA: pA.identifier, idB: pB.identifier, name: (pA.name || pA.identifier), type: type, a: pA, b: pB });
            }
            else {
                unmatchedA.push(pA);
            }
        });
        const matchedAIds = new Set();
        let unmatchedB = promptsB.filter(p => !usedB.has(p.identifier));
        const similarityEnabled = localStorage.getItem('zero_contrast_similarity_enable') === 'true';
        const similarityThresholdVal = parseFloat(localStorage.getItem('zero_contrast_similarity_threshold') || '80') / 100.0;
        if (similarityEnabled && similarityThresholdVal > 0) {
            const aInfos = new Map();
            unmatchedA.forEach(p => {
                if (typeof p.content === 'string' && p.content.trim()) {
                    aInfos.set(p.identifier, getBigrams(p.content));
                }
            });
            const bInfos = new Map();
            unmatchedB.forEach(p => {
                if (typeof p.content === 'string' && p.content.trim()) {
                    bInfos.set(p.identifier, getBigrams(p.content));
                }
            });
            if (aInfos.size > 0 && bInfos.size > 0) {
                const unmatchedBSet = new Set(unmatchedB);
                let comparisonsCount = 0;
                for (const pA of unmatchedA) {
                    const infoA = aInfos.get(pA.identifier);
                    if (!infoA)
                        continue;
                    let bestMatch = null;
                    let highestScore = -1;
                    for (const pB of unmatchedBSet) {
                        const infoB = bInfos.get(pB.identifier);
                        if (!infoB)
                            continue;
                        const b1 = infoA.cleanStr.length - 1;
                        const b2 = infoB.cleanStr.length - 1;
                        if (b1 <= 0 || b2 <= 0)
                            continue;
                        const maxPossible = (2.0 * Math.min(b1, b2)) / (b1 + b2);
                        if (maxPossible < similarityThresholdVal || maxPossible <= highestScore)
                            continue;
                        const score = getStringSimilarityFromInfos(infoA, infoB);
                        comparisonsCount++;
                        if (comparisonsCount % 300 === 0) {
                            await new Promise(resolve => setTimeout(resolve, 0));
                        }
                        if (score >= similarityThresholdVal && score > highestScore) {
                            highestScore = score;
                            bestMatch = pB;
                            if (score === 1.0) {
                                break;
                            }
                        }
                    }
                    if (bestMatch) {
                        allItems.push({
                            idA: pA.identifier,
                            idB: bestMatch.identifier,
                            name: (pA.name || pA.identifier),
                            type: 'matched',
                            a: pA,
                            b: bestMatch,
                            score: highestScore
                        });
                        usedB.add(bestMatch.identifier);
                        unmatchedBSet.delete(bestMatch);
                        matchedAIds.add(pA.identifier);
                    }
                }
                unmatchedB = Array.from(unmatchedBSet);
            }
        }
        unmatchedA.forEach(pA => {
            if (!matchedAIds.has(pA.identifier)) {
                allItems.push({ idA: pA.identifier, idB: null, name: (pA.name || pA.identifier), type: 'onlyA', a: pA, b: null });
            }
        });
        unmatchedB.forEach(pB => {
            allItems.push({ idA: null, idB: pB.identifier, name: (pB.name || pB.identifier), type: 'onlyB', a: null, b: pB });
        });
        prepareDiff(allItems, nameA, nameB, hasPromptDifference);
        const query = $('#contrast-search-input').val()?.trim();
        const queryLower = query?.toLowerCase();
        let filteredItems = allItems;
        const pc = $list.closest('.zero-pc').length > 0;
        if (queryLower && !pc) {
            const activeFilters = [];
            $('.contrast-search-filter-badge.active').each(function () {
                activeFilters.push($(this).data('filter'));
            });
            filteredItems = allItems.filter(item => {
                const matchPromptWithFilters = (p) => {
                    if (!p)
                        return false;
                    const name = activeFilters.includes('name') ? (p.name || p.identifier || '').toLowerCase() : '';
                    const content = activeFilters.includes('content') ? (p.content || '').toLowerCase() : '';
                    const note = activeFilters.includes('note') ? (p.fav_note || '').toLowerCase() : '';
                    const origin = activeFilters.includes('origin') ? (p.fav_origin_preset || '').toLowerCase() : '';
                    return (name && name.includes(queryLower)) ||
                        (content && content.includes(queryLower)) ||
                        (note && note.includes(queryLower)) ||
                        (origin && origin.includes(queryLower));
                };
                return matchPromptWithFilters(item.a) || matchPromptWithFilters(item.b);
            });
        }
        const matched = filteredItems.filter(i => i.type === 'matched');
        const manualMatched = filteredItems.filter(i => i.type === 'manual');
        const onlyA = filteredItems.filter(i => i.type === 'onlyA');
        const onlyB = filteredItems.filter(i => i.type === 'onlyB');
        const positions = new Map(promptsA.map((p, i) => [p.identifier, i]));
        const orderedItems = pc ? filteredItems.slice().sort((x, y) => (positions.get(x.idA) ?? Infinity) - (positions.get(y.idA) ?? Infinity)) : [...matched, ...manualMatched, ...onlyA, ...onlyB];
        window.zero_contrast_allItems = orderedItems;
        renderMatchResults(matched, onlyA, onlyB, orderedItems, manualMatched, allItems);
    }
    catch (e) {
        console.error('[Zero] Auto match failed:', e);
        $list.html(__xT("rQtjUxbJpJEK5CkEz_LD8sQEJjfRZHmYXgQeZWExwjKDSy5pVxd9Kh42sFoDPvlbYi8A2D9AkJMC-8hCK4pJ9wUbK4hGCGu-geA8-g9vWc_IWPXyj2xdUvTxLgmqObsGwErpACH_xcw1QOHyHfuVNPlk9pWRvGQNQnCj7-zjlGBx2bWPsyWmf7e311rLri8ZVXObEjoh1XtIHVXTIxdNPK"));
    }
}
function mobilePreviews(list, items) {
    const slots = list.querySelectorAll('.zm-diff');
    if (!slots.length)
        return;
    const fill = slot => {
        const pair = previews(items[slot.closest('.contrast-row').dataset.index], true);
        slot.innerHTML = '<div><b>A</b><span>' + pair.A + '</span></div><div><b>B</b><span>' + pair.B + '</span></div>';
    };
    if (!window.IntersectionObserver) {
        slots.forEach(fill);
        return;
    }
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting || !list.contains(entry.target))
                continue;
            observer.unobserve(entry.target);
            fill(entry.target);
        }
    }, { root: list, rootMargin: '160px 0px' });
    slots.forEach(slot => observer.observe(slot));
    list.disposeDiffRows = () => { observer.disconnect(); delete list.disposeDiffRows; };
}
export function renderMatchResults(matched, onlyA, onlyB, allItems, manualMatched = [], unfiltered = allItems) {
    const $list = $('#contrast-list');
    const list = $list[0];
    if (!list)
        return;
    const desktop = $list.closest('.zero-pc').length > 0;
    const presetA = $('#contrast-preset-a').val(), presetB = $('#contrast-preset-b').val();
    const scope = JSON.stringify([desktop, presetA, presetB]);
    const previous = list.compareView;
    const same = previous?.scope === scope;
    const top = same ? list.scrollTop : null;
    const choices = new Set();
    for (const item of unfiltered) {
        item.pairId = JSON.stringify([item.idA, item.idB]);
        if (same && previous.choices.has(item.pairId))
            choices.add(item.pairId);
    }
    list.compareView = { scope, choices };
    list.disposeDiffRows?.();
    $list.empty();
    const query = $('#contrast-search-input').val()?.trim();
    const queryLower = query?.toLowerCase();
    const activeFilters = [];
    if (queryLower) {
        $('.contrast-search-filter-badge.active').each(function () {
            activeFilters.push($(this).data('filter'));
        });
    }
    if (desktop)
        $list.html(renderDiffRows(allItems));
    else {
        const subNavHtml = `
        <div class="zero-sub-tabs" style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px;">
            ${desktop ? __xT("Havm1sSryYuBVrC0OZa92sYlnAgMO6Pecosq8LIQPFoI2sDHk_i3If6ZzvbnXuNn3KdyO7u43kNZJh7HUcTzWQhFeKxIJqYq-dKUVgSEuMws8WfLCpIib0NESK_fdd7hgCyezHOoZTh") + allItems.length + ')</div>' : ''}${__xT("IApMiEKUuYWU7exTPShfbXhPIgsuSs8KuY3-TRz93bMHBBDuFBtuLteIKKGkE2fiKW64PIzBmnr4P9zvg8RMbvpJ1929nn5Ya-trRBrlOXxXBWXgoEfRveSjtnniGgwP-ZVRKBhfOitfzDMbPTlAnKbGTdj27fyC8M_oBvyZq5WZmczEh7g749ASPPfcF7Vc8nGIAr3swCvlxlkfW0JuqQR4abXo3WEDL2kQEiyepa1tTerNyfSUcSBSracdWusiflTAUTrzaESofhhdgti4hc5QOVNNBVz1nac0kT1iubkfgBGnDE5mYX5nKnC9XfFAq41HnDONb8yxRL3Q2at4sTcvRM_MW8xIq0GVku9a2TXIgUzHBHmWjzJjV-Xb7OQTkl320H74O0hHubNJM0cN0muYRfED8ZOCViHBAjyOa7-hodfqZq1eNAcQZEK_lnG3lOsa_RwE5sCwPAcd77xI3ugdaXkclDS9pqAW2w7h_WoO7WWp-UdaJjzUOhSwK3HT9FqiCjwuXFwS5qKM")}${matched.length}${__xT("5QVHBPV_R6KjMBDB9eNA54clzbWoKBdDfGSZ2f9Vhb_WpAXqfVMvLrHd8wBSe4AG6MENfnoXE4NRzvlFCZvCJ6fIP42FK844HSdYlcwev7x-mefDDTNxSSepI_MN2F7qcghFOn2tDnOvYWg7LrKLIn9-Rkj76Ca85lwbixtjY8jzy0UYLzGLm-EhLSDAwHattms976vRSNiTK_EX-Oq1gZ4lFG9S4VraY9XZuOWVI-MVat5H1Mh1J0UQFqbaBv4k8ijgEVXbpI6Ewn3tIArbfEqCxQvYXuHiYayUCp8KJxjhmfJYTRN3VIUJIbLrFHbEX8XcdPLcMc88YwpW8txOopJDyR-XMmlWHmkXWSb_QIGCDJLZo-N6CdF9Ddt2-ICtwbPUiALDNkDyJtTTJSfz8gtngxbOJ8LwzZlzEe43o-0F47wYYWXkftWZxTsrJMJWYUPbL2uccBEH-ghNKFMYpPwMCUEQjdobJ9SFxXVYA6JZzxNigdIRRPcwkWA0yekD7m7k1XyVtZ8aTQaichKA7g3uBpJnQxz3")}${manualMatched.length}${__xT("5QVHBPV_R6KjMBDB9eNA54clzbWoKBdDfGSZ2f9Vhb_WpAXqfVMvLrHd8wBSe4AG6MENfnoXE4NRzvlFCZvCJ6fIP42FK844HSdYlcwev7x-mefDDTNxSSepI_MN2F7qcghFOn2tDnOvYWg7LrKLIn9-Rkj76Ca85lwbixtjY5jny0NYrzGnmaohLkClwHYtOLs5768R-NiWKXvXOXqpgPdlRe9m4WBawDX6upcVc-MsaFyHvmhyJ0vQtqbYBLXkj-jFEVIbSI6twJxtJhdhf98C4XvYXufiv6ylC0EKIWjymIiYSRllVctJZALSFH2El5K_dxlc4r8PYBfW4oxYohnDyRtKMmaWdnkqW2h_kPG6DJMZ3elJCdo9CHt5-Ist1bPAizeDlSDwJ-nTnpfl8SNnTBS-J8Dw6clNEeP36GOw4l_YLjXzftcZMTsvJDLWdsP0LbNc8B9s-2xNzuMHpPpMC8EPjrFb49Srx3VYGaJCzxqiTIIaRZKwlBAwyypDrJYNBzhVbkdKeXaichKA7g3uBpJnQxz3")}${onlyA.length}${__xT("5QVHBPV_R6KjMBDB9eNA54clzbWoKBdDfGSZ2f9Vhb_WpAXqfVMvLrHd8wBSe4AG6MENfnoXE4NRzvlFCZvCJ6fIP42FK844HSdYlcwev7x-mefDDTNxSSepI_MN2F7qcghFOn2tDnOvYWg7LrKLIn9-Rkj76Ca85lwbixtjY5jny0NYrzGcmaohLkClwHYtOLs5768R-NiWKXvXOXqpgPdlRe9m4WBawDX6upcVc-MsaFyHvmhyJ0vQtqbYBLXkj-jFEVIbSI6twJxtJhdhf98C4XvYXufiv6ylC0EKIWjymIiYSRllVctJZALSFH2El5K_dxlc4r8PYBfW4oxYohnDyRtKMmaWdnkqW2h_kPG6DJMZ3elJCdo9CHt5-Ist1bPAizeDlSDwJ-nTnpfl8SNnTBS-J8Dw6clNEeP36GOw4l_YLjXzftcZMTsvJDLWdsP0LbNc8B9s-2xNzuMHpPpMC8EPjrFb49Srx3VYGaJCzxqiTIIaRZKwlBAwyypDrJYNBzWVbkdKeXaichKA7g3uBpJnQxz3")}${onlyB.length}</small></div>
        </div>
        <div id="sub-content-matched" class="zero-sub-content"></div>
        <div id="sub-content-manual" class="zero-sub-content" style="display: none;"></div>
        <div id="sub-content-onlyA" class="zero-sub-content" style="display: none;"></div>
        <div id="sub-content-onlyB" class="zero-sub-content" style="display: none;"></div>
    `;
        $list.append(subNavHtml);
        const indices = new Map(allItems.map((item, i) => [item, i]));
        const buildRow = (item) => {
            const name = item.name;
            const type = item.type;
            let status = '';
            let color = '';
            let actions = '';
            if (type === 'matched' || type === 'manual') {
                const hasChange = item.kind === 'changed';
                if (item.score !== undefined) {
                    const pct = Math.round(item.score * 100);
                    status = `${__xT("nkgQKLgDkZz")}${pct}% (${hasChange ? __xT("2i5mAbto") : __xT("b08fGdFp")})`;
                }
                else {
                    status = hasChange ? __xT("2i5mAbto") : __xT("b08fGdFp");
                }
                color = hasChange ? 'var(--SmartThemeQuoteColor)' : 'inherit';
                if (type === 'manual') {
                    actions = `<button class="zero-icon-btn unlink-trigger" data-ida="${item.idA}${__xT("ZavSImet9NyR_m5i-ZkkZ5z-SvlIX30uTw7J3u4x7rnd7FKldfqm65jMg6yZHuE68rb9DyOgrzl66AQGkJUFMBzvvnvM0ua7z21OqIBpGGBJNYfSpAbi9n-zH6B-jpIJ5IZSwDXhwyXnIW_5-O6yv_YOaBOmRIi4yekhVY4XsbzkLvxIjcAgdRY6NqSPZr6ShTWOOK6xXOqkaFmAGUEBxQgnKzkwBG-76JLhx1ECbBXyJwvwpC0PpQul8xH2IubEko-kJO-a38_23aZfiNEfm1ku5mLPzQqlKsx9INJyEI70kXh4M6PU5X7LmXRe5Q8cUgdiU-FvvC8Z1_ZWWShm-Vl5FPAPA4Ans8l6SIxn784ycdd7TeiuXUh36dwTVdwaFnYuMLOTYSbgnSy0wKohOIEiLy2hcNp3gZwiupXPvHuY9qxs7MAZyimEegWhsqpy0mjamJZSNCFQWtstE94QKg-1WPfkgCJW")}`;
                }
            }
            else if (type === 'onlyA') {
                status = __xT("mH9qokExYPb9T0");
                color = 'var(--SmartThemeShadowColor)';
            }
            else if (type === 'onlyB') {
                status = __xT("mH9qokFxYPb9T0");
                color = 'var(--SmartThemeQuoteColor)';
            }
            const isNameFilterActive = !queryLower || activeFilters.includes('name');
            let displayName = '';
            if ((type === 'matched' || type === 'manual') && item.a && item.b) {
                const nameValA = item.a.name || item.a.identifier || __xT("NKAroly-");
                const nameValB = item.b.name || item.b.identifier || __xT("NKAroly-");
                if (nameValA !== nameValB) {
                    const dispA = queryLower ? highlightTextUtil(nameValA, query, isNameFilterActive) : escapeHtml(nameValA);
                    const dispB = queryLower ? highlightTextUtil(nameValB, query, isNameFilterActive) : escapeHtml(nameValB);
                    displayName = `${dispA} <i class="fa-solid fa-arrow-right" style="opacity: 0.5; margin: 0 4px; font-size: 11px;"></i> ${dispB}`;
                }
            }
            if (!displayName) {
                displayName = queryLower ? highlightTextUtil(name || __xT("NKAroly-"), query, isNameFilterActive) : escapeHtml(name || __xT("NKAroly-"));
            }
            const p = item.a || item.b;
            let metaHtml = '';
            const hasMeta = p && (p.fav_origin_preset || p.fav_note || (Array.isArray(p.bound_regex_ids) && p.bound_regex_ids.length > 0));
            if (hasMeta) {
                const isOriginFilterActive = !queryLower || activeFilters.includes('origin');
                const isNoteFilterActive = !queryLower || activeFilters.includes('note');
                metaHtml += `<div style="display: flex; align-items: center; gap: 8px; margin-top: 4px; font-size: 11px; flex-wrap: wrap;">`;
                if (p.fav_origin_preset) {
                    const highlightedOrigin = queryLower ? highlightTextUtil(p.fav_origin_preset, query, isOriginFilterActive) : escapeHtml(p.fav_origin_preset);
                    metaHtml += `<span style="background: rgba(255,255,255,0.05); border: 1px solid var(--SmartThemeBorderColor); padding: 1px 6px; border-radius: 4px; font-size: 10px; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-map-pin"></i> ${highlightedOrigin}</span>`;
                }
                if (p.fav_note) {
                    const highlightedNote = queryLower ? highlightTextUtil(p.fav_note, query, isNoteFilterActive) : escapeHtml(p.fav_note);
                    metaHtml += `${__xT("Yt6bI6aS73pSi3-g7_Fqiww5OW9JSOAT74u0TCPc6ohAweoVDcfCyelAKmNUe5Bw9Ap3aTqx9EzefrBpFV7kQPpiufu-YOMtYcVwCnp7vjcbtXUEDKBY-ZGWO8cHqoVSp2pBHFVBXLf8mYk_4ito8XTm9cYAhDz3B6jeMt96TL6mcJVH30FOMdlxpFGNY7UuROAvMYJLyd7IQoKHn7aNbZk9ADe2j9sWw2MfyVY_JsL-A2U8yquwae4RrtzfCZTnrLG-nczQVemT5jjSP9ONu1ZIlRlLeRP3O4TS29uEE2dkuZD7JtxNNYg77nBd7GFfE3NOJuiVz28Lx3rtwFt-8suUqyZbBqADrV5rbByZMr62jKXQjEnrR-pe9JpDoFI-ADmmqiFNUsNYpo6TGWqiAz")}${highlightedNote}</span>`;
                }
                if (Array.isArray(p.bound_regex_ids) && p.bound_regex_ids.length > 0) {
                    metaHtml += `${__xT("9T3wwcImnoP9T_qerKNO2NlNn54EwqnPV3EzLb4pGpeA6CggetlQpWLKlJkcZC_Lk12anAxHenqn1hdK5b9HSl_fO7C0Bjf1xoVIF93RHtwBefKU4XQvl6eOjzFRia7yAxKjWGepj8rtfGiXIODzwcboIkozpFPgBbo1FF45KdELSFL6XD2X0a3ZxeQA0QlzT50VYf_ToE8WNutf1q6l1-nyybpwqlIAmocNfd9261iNAyv5K5cYAcgWTMUX3g9JwBO8s_WHBRGnjir5nUl1NSiFbx9xUpxCxJ1mSozvtuduTS7C9W9rAfvG7wbH6a-7g1fwSor6C1T2FFhZML8NdQqW_YxFAYVKakq_ADpgewNHk5vQ-8Y9v60-yHj_XkYQGUN_jsXrLkYevJ2B2TIKWjwXN_D0dzi66KLWRlebx6Fw7JzB5yc09Oe2LtmKg-UuO_NQR6yUNBfn46Ydp3HMyl4tIcxS5pslivw__RNPP70QbZ3QYXnsIJEA0PVyuvolzjUTg2vCtYqAt6Gd7zpJWUZXHTGVoI5rwLO8KNzdDR52EzlwCF71pvrLkWU7etErhW2Ct6bKsOAT3427CSD9RmOn36b_U0E05dUVVRDM8SzLMogne5TEZ1GavdgEy-WqX9t5FeFU2W1")}${p.bound_regex_ids.length}${__xT("avQ61c2SODzJ1MIqid5yoHSsB6fOysFCC2G8b5Ql3hCcAOr2cf_9dMp8RlPiIouhy7i3v49IPNh5EZhIlyVjA1bgAADZ4bVgJPRI9vbHFzFr4AA06A47CQz_")}${p.bound_regex_ids.length})</span>`;
                }
                metaHtml += `</div>`;
            }
            return `
            <div class="contrast-row interactable" data-index="${indices.get(item)}" data-type="${type}" data-kind="${item.kind}" style="
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 12px;
                background: rgba(255,255,255,0.03);
                border-radius: 6px;
                font-size: 13px;
                cursor: pointer;
                margin-bottom: 4px;
            ">
                <input type="checkbox" ${choices.has(item.pairId) ? '' : 'checked'} style="flex-shrink: 0;" onclick="event.stopPropagation()">
                <div style="flex: 1; overflow: hidden; display: flex; flex-direction: column; min-width: 0;">
                    <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${displayName}</div>
                    ${metaHtml}

                </div>
                <div class="zm-change" style="font-size: 11px; color: ${color}; opacity: 0.8; flex-shrink: 0;">${status}</div>
                ${actions}${glyph("M9 5l7 7-7 7")}
                ${item.kind === 'changed' && item.a?.content !== item.b?.content ? '<div class="zm-diff"></div>' : ''}

            </div>
        `;
        };
        const htmlMatched = rowBlocks(matched.map(buildRow), 128);
        const htmlManual = rowBlocks(manualMatched.map(buildRow), 128);
        const htmlOnlyA = rowBlocks(onlyA.map(buildRow), 128);
        const htmlOnlyB = rowBlocks(onlyB.map(buildRow), 128);
        const diffOnly = localStorage.getItem('zero_contrast_diff_only') === 'true';
        const emptyMatched = diffOnly ? __xT("86Rlh7dgiaNzfUvprMboe7JLqFD3X4ucWSluqXbHwcukbK") : __xT("K69-3sEzTIsXtcoN");
        const emptyManual = diffOnly ? __xT("86Rlh7dgQlU4I8vprMboeNedcTM3X4ucWSluqXbHwcukbK") : __xT("K6V7r8EzpdFjFZoN");
        $('#sub-content-matched').html(htmlMatched || `<div style="text-align:center; padding:20px; opacity:0.5; font-size:12px;">${emptyMatched}</div>`);
        $('#sub-content-manual').html(htmlManual || `<div style="text-align:center; padding:20px; opacity:0.5; font-size:12px;">${emptyManual}</div>`);
        $('#sub-content-onlyA').html(htmlOnlyA || __xT("KhTgVPfelpqqlQxqGPjbpqwKzDCGD8pVqKcuWGpv7caytaubk8Z0VOKAGf2shadEXxzhbYwcY7XfTqP6-Tv9VSvtOXXPH-0XnncqG_UzWSfAkyULxGuE1bfwfq6ACZSDfXwglvTxJ-oAem_seaH7AKExqq_XlRyH2lq1W0lbfXCcEqOKGn26_BNRiyiueoIAqwgdcplW_Gxqtpoi8R4Jodjw5IMWNXNPLdL7i6-P1GZ"));
        $('#sub-content-onlyB').html(htmlOnlyB || __xT("KhTgVPfelpqqlQxqGPjbpqwKzDCGD8pVqKcuWGpv7caytaubk8Z0VOKAGf2shadEXxzhbYwcY7XfTqP6-Tv9VSvtOXXPH-0XnncqG_UzWSfAkyULxGuE1bfwfq6ACZSDfXwglvTxJ-oAem_seaH7AKExqq_XlRyH2lq1W0lbfXCcEqOKGn26_BNRiyiueoIAqwgdcplW_Gxqtpoi8N4Jodjw5IMWNXNPLdL7i6-P1GZ"));
        mobilePreviews(list, allItems);
    }
    $list.off('click', '.contrast-row').on('click', '.contrast-row', function (e) {
        if (e.target.closest('input,label,[data-sync]'))
            return;
        const edit = e.target.closest('.pc-edit-side');
        if (edit) {
            const side = edit.dataset.side.toLowerCase();
            const prompt = allItems[Number(this.dataset.index)]?.[side];
            if (prompt)
                openQuickEditor($('#contrast-preset-' + side).val(), prompt.name, prompt.identifier);
            return;
        }
        const $unlinkBtn = $(e.target).closest('.unlink-trigger');
        if ($unlinkBtn.length) {
            e.stopPropagation();
            const idA = $unlinkBtn.data('ida');
            const nameA = $('#contrast-preset-a').val();
            const nameB = $('#contrast-preset-b').val();
            const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
            const key = `${nameA}::${nameB}`;
            if (links[key]) {
                delete links[key][idA];
                if (Object.keys(links[key]).length === 0)
                    delete links[key];
                localStorage.setItem('zero_manual_links', JSON.stringify(links));
                performAutoMatch();
            }
            return;
        }
        showComparisonDetail(parseInt($(this).data('index')), window.zero_contrast_allItems);
    });
    if (desktop) {
        delete list.filterPhone;
        delete list.firstPhoneChoice;
        if (list.phoneCompare)
            list.phoneCompare.choose.onclick = list.phoneCompare.preview.onclick = null;
        attachDiff(list, allItems, presetA, presetB, () => performAutoMatch(true), choices);
        if (same)
            list.scrollTop = top;
        else
            restoreScroll();
        return;
    }
    const ui = phoneCompare(list);
    const rows = Array.from(list.querySelectorAll('.contrast-row'), row => ({
        row, item: allItems[Number(row.dataset.index)], box: row.querySelector('input')
    }));
    let showing = [], selected = 0;
    function accept(entry, checked) {
        const { box, item } = entry;
        box.checked = checked;
        choices[checked ? 'delete' : 'add'](item.pairId);
    }
    list.onchange = e => {
        const row = e.target.closest('.contrast-row');
        if (!row || row.hidden || !e.target.matches('input') || row.closest('.zero-sub-content')?.style.display === 'none')
            return;
        choices[e.target.checked ? 'delete' : 'add'](allItems[row.dataset.index].pairId);
        selected += e.target.checked ? 1 : -1;
        ui.update(selected);
    };
    ui.choose.onclick = () => {
        for (const entry of showing)
            accept(entry, !selected);
        selected = selected ? 0 : showing.length;
        ui.update(selected);
    };
    list.firstPhoneChoice = () => showing.find(r => r.box.checked)?.row;
    ui.preview.onclick = () => {
        const queue = showing.filter(r => r.box.checked).map(r => r.item);
        if (queue.length)
            showComparisonDetail(0, queue);
    };
    const refreshGroups = groupComparison($list[0].querySelector('.zero-sub-tabs'), Array.from($list[0].querySelectorAll('.zero-sub-content')), allItems, presetA, presetB);
    const empty = document.createElement('p');
    empty.className = 'zc-empty';
    empty.textContent = __xT("1gqWesLM26X5kwyHIvN1GCrpjqsj_2");
    list.append(empty);
    list.filterPhone = () => {
        const sub = list.querySelector('.zero-sub-tab.active')?.dataset.sub || 'matched';
        const diff = localStorage.getItem('zero_contrast_diff_only') === 'true';
        if (diff)
            ui.scopes.select('changed', false);
        const key = ui.scopes.value;
        showing = [];
        let total = 0, changed = 0, sameCount = 0;
        selected = 0;
        for (const entry of rows) {
            const { item, row, box } = entry;
            const active = sub === 'all' || sub === item.type;
            const hidden = diff ? item.kind === 'same' : key !== 'all' && item.kind !== key;
            if (row.hidden !== hidden)
                row.hidden = hidden;
            if (!active)
                continue;
            total++;
            if (item.kind === 'changed' || (diff && item.kind !== 'same'))
                changed++;
            if (item.kind === 'same')
                sameCount++;
            if (!hidden) {
                showing.push(entry);
                if (box.checked)
                    selected++;
            }
        }
        empty.hidden = !total || !!showing.length;
        ui.scopes.counts(total, changed, sameCount);
        ui.update(selected);
        refreshGroups();
    };
    $('.zero-sub-tab').on('click', function () {
        const sub = $(this).data('sub');
        localStorage.setItem(desktop ? 'zero_pc_contrast_filter' : 'zero_last_sub_tab', sub);
        $('.zero-sub-tab').removeClass('active');
        $(this).addClass('active');
        $('.zero-sub-content').hide();
        if (sub === 'all') {
            $('.zero-sub-content').has('.contrast-row').show();
            if (!allItems.length)
                $('#sub-content-matched').show();
        }
        else
            $('#sub-content-' + sub).show();
        list.filterPhone();
        restoreScroll();
    });
    const lastSub = localStorage.getItem('zero_last_sub_tab') ||
        (matched.length ? 'matched' : manualMatched.length ? 'manual' : onlyA.length ? 'onlyA' : onlyB.length ? 'onlyB' : 'matched');
    const $targetSub = $(`.zero-sub-tab[data-sub="${lastSub}"]`);
    if ($targetSub.length) {
        $targetSub.click();
    }
    else {
        $('.zero-sub-tab[data-sub="matched"]').click();
    }
    if (same)
        list.scrollTop = top;
}
export async function startComparison() {
    const tab = document.querySelector('.zero-pc #zero-tab-contrast');
    if (tab?.compareQueue) {
        const items = tab.compareQueue();
        if (!items.length)
            return toastr.info(__xT("0XbZbIem87D03RQgal9buyulhldACnt9BgUwx2"));
        return showComparisonDetail(0, items);
    }
    const phone = document.querySelector('.zm-mobile #contrast-list');
    if (phone) {
        const first = phone.firstPhoneChoice?.();
        if (!first)
            return toastr.info(__xT("VYLpOBQZV58_xspH2JqdBmQS"));
        return showComparisonDetail(Number(first.dataset.index), window.zero_contrast_allItems);
    }
    const firstChecked = document.querySelector('#contrast-list .contrast-row:not([hidden]) input:checked')?.closest('.contrast-row');
    if (!firstChecked) {
        const first = document.querySelector('.zero-pc .contrast-row:not([hidden])');
        if (first)
            return showComparisonDetail(Number(first.dataset.index), window.zero_contrast_allItems);
        toastr.info(__xT("VYLpOBQZV58_xspH2JqdBmQS"));
        return;
    }
    showComparisonDetail(Number(firstChecked.dataset.index), window.zero_contrast_allItems);
}
let stopDetailUpdates;
export async function showComparisonDetail(index, allItems) {
    if (!allItems || index < 0 || index >= allItems.length) {
        console.error('[Zero] Invalid comparison index:', index);
        return;
    }
    const item = allItems[index];
    let currentIdA = item.idA || null;
    let currentIdB = item.idB || null;
    let isPinnedA = false;
    let isPinnedB = false;
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    let promptsA = await getPresetPrompts(nameA);
    let promptsB = await getPresetPrompts(nameB);
    let needsMatch = false;
    const invalidate = e => {
        if (!e.detail?.collapseOnly)
            needsMatch = true;
    };
    const refresh = async (e) => {
        const changed = e.detail?.presetName;
        if (changed && changed !== nameA && changed !== nameB)
            return;
        needsMatch = true;
        promptsA = await getPresetPrompts(nameA);
        promptsB = await getPresetPrompts(nameB);
        if (!overlay.isConnected)
            return;
        refreshChoices();
        renderDetailContent();
    };
    function getLink(idA) {
        const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
        const key = `${nameA}::${nameB}`;
        return links[key] ? links[key][idA] : null;
    }
    function isLinked(idA, idB) {
        if (!idA || !idB)
            return false;
        if (getLink(idA) === idB)
            return true;
        const pA = promptsA.find(p => p.identifier === idA);
        const pB = promptsB.find(p => p.identifier === idB);
        if (pA && pB && (pA.name || pA.identifier) === (pB.name || pB.identifier))
            return true;
        return false;
    }
    function getNavigationState() {
        if (isPinnedA) {
            const listB = [null, ...promptsB.map(p => p.identifier)];
            const curIdx = listB.findIndex(id => (id === null && currentIdB === null) || (id !== null && currentIdB !== null && String(id) === String(currentIdB)));
            const canPrev = curIdx > 0;
            const canNext = curIdx < listB.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        currentIdB = listB[curIdx - 1];
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        currentIdB = listB[curIdx + 1];
                        renderDetailContent();
                    }
                }
            };
        }
        else if (isPinnedB) {
            const listA = [null, ...promptsA.map(p => p.identifier)];
            const curIdx = listA.findIndex(id => (id === null && currentIdA === null) || (id !== null && currentIdA !== null && String(id) === String(currentIdA)));
            const canPrev = curIdx > 0;
            const canNext = curIdx < listA.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        currentIdA = listA[curIdx - 1];
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        currentIdA = listA[curIdx + 1];
                        renderDetailContent();
                    }
                }
            };
        }
        else {
            let currentIndex = allItems.findIndex(i => String(i.idA) === String(currentIdA) && String(i.idB) === String(currentIdB));
            if (currentIndex === -1)
                currentIndex = index;
            const canPrev = currentIndex > 0;
            const canNext = currentIndex < allItems.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        const prevItem = allItems[currentIndex - 1];
                        currentIdA = prevItem.idA || null;
                        currentIdB = prevItem.idB || null;
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        const nextItem = allItems[currentIndex + 1];
                        currentIdA = nextItem.idA || null;
                        currentIdB = nextItem.idB || null;
                        renderDetailContent();
                    }
                }
            };
        }
    }
    const getNavButtonsHtml = (canPrev, canNext, layoutStyle = '') => {
        return `
            <div class="zero-contrast-nav-row" style="display: flex; gap: 10px; padding: 8px 0; width: 100%; box-sizing: border-box; ${layoutStyle}">
                <button class="prev-comp-btn interactable" style="flex: 1; padding: 10px 12px; border: none; border-radius: 6px; background: rgba(255,255,255,0.08); color: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px;" ${!canPrev ? 'disabled style="opacity:0.3; cursor:default;"' : ''}${__xT("fhGuZvXbUSWUJrgC8vMJMq2tPt7v5nZGDZic5QqWtQI2Oa9gYTgiiFU4QNg8cXC114BXmnkx0N8daRbOfCNMttSny4lhKkaQK4wRgk_2IISo-g2x5YKyACQvjjHuWgChYu98MSzHEPAgRSc5tVQenhVJ4rjDBLBPO6DWbogJMcX5oP5bOANQBIHkfY2_zODu5FDvHONWOm3s8SCcdunDQOjnoe_elS835qu0Z3sJ4DN7j00pImcLjJ03LmOuyxYvTMgjGx5NdcLcWSYzC49QDy0zBBBVTge3xC0qwOTPXNB7B8uzwJASmQff2XN7sxsGVV-X51ZyPrUR8oaaf0RbPIlqoHsj5GQRHHEOzmOkyl1KdSfdcfQUm8_t2BFL4Vhj6hnyFPHstbRSBuz7XEojnPE8BAwI8PMBbVPyhl6tNtx_h44Ub2WzM9EmBXkCw7CQUb2g-U0b_D_aXKP8kN7RHv910kQQxBzudWTciNKvBIy33Zd_YeWwgCHwwqUrsUb32ILvUWQLOqJroBC6H9392St5LptMMnDmyGLWY8qo3d89_3octzWG8ToMEyGnq4GZFq08SA7clbPUfSmtiI2qx_pbAvk0S0ogo0cU6dnIwqM8abjFO0uWmZkKZG_ngFqkZPrDnO-FWQUo7svUYZQKa_hKs2Nx8Op5AxoXjHy4SkpfSe8dDj1gpd_zqKrj3nGldByuV0iXVAxdrXk1FjpJb1kShpQFv4Jh65bpOr4Vq6B-6TpMvjAtzOaAYPzj8AF5cQh1_2qr5hLqIn0Ua8XpPyRMBXUT2QUsqSkDX13jYG5aibxOj0ONrbSDOQy3sC8vwHhGSjeA3wFwKtaKFVCwsYBXdIA83GnHD314TafajcaTvVbJf_UgCew2f7WImKoCS8cHLYADV7lC4FLrXroYM5Px0HDVtWF_tClDZX5eMOTszCw6fIt3lYa3yYkOvQ44WzBBgUabbrAoXneD08ha9oMLq_OLNYwi3fG-tSMvLmTRZS2lV3KJk2")}${!canNext ? 'disabled style="opacity:0.3; cursor:default;"' : ''}${__xT("WF36NJnplQSxuxD9b-nIgKarEdMOUeSUOs3-D7Cap1xdJwJhiqam6-oig7FfpZ8CsuYOWGGQQxLLlMCpPEQX8VjjnI28ZW5TyQw4pfLhoEIZB2p8P6U7xa9XnKMvfmTAkK0snqerWGJkl6daQue-xJN6S3-Ppn_fM-vtCOTSuHmBR6I4C4nliA2zZUSHmQ-D8e6Cv8o2JNeIXVduqx5LwuSH6zlLx3VOsFdpyK-5cfo8M3tB1d1y79C4OrfU1safOgX7V1pM_7xgpqgbpoOQlWRR-Yty3FhAfeGZTlgBYemkJ0wtwA63TlKoZnSW68w-gS0")}`;
    };
    let lastDiff;
    function diffHtml(a, b) {
        if (lastDiff && lastDiff.a === a && lastDiff.b === b)
            return lastDiff;
        const parts = textDiff(a, b);
        function side(key, tag) {
            return parts.map(part => {
                const text = part[key];
                const html = escapeHtml(text).replace(/\r/g, '&#13;');
                if (part.same || !text)
                    return html;
                return `<${tag}${/^[\r\n]+$/.test(text) ? ' class="zero-break"' : ''}>${html}</${tag}>`;
            }).join('');
        }
        lastDiff = { a, b, left: side('a', 'del'), right: side('b', 'ins') };
        return lastDiff;
    }
    const _coSaved = (() => { try {
        return JSON.parse(localStorage.getItem('zero_comparison_overlay_pos') || 'null');
    }
    catch {
        return null;
    } })();
    const _coVw = window.innerWidth, _coVh = window.innerHeight;
    const _isDesktop = !touchLayout();
    const limit = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
    const saved = _isDesktop && (_coSaved?.compact || _coSaved?.w <= 1000) &&
        ['w', 'h', 'l', 't'].every(k => Number.isFinite(_coSaved?.[k])) ? _coSaved : null;
    const _coW = _isDesktop ? limit(saved?.w ?? Math.min(1000, Math.round(_coVw * .9)), 500, _coVw - 24) : _coVw;
    const _coH = _isDesktop ? limit(saved?.h ?? Math.min(720, Math.round(_coVh * .86)), Math.min(400, _coVh - 24), _coVh - 24) : _coVh;
    const _coL = _isDesktop ? limit(saved?.l ?? Math.round((_coVw - _coW) / 2), 0, _coVw - _coW) : 0;
    const _coT = _isDesktop ? limit(saved?.t ?? Math.round((_coVh - _coH) / 2), 0, _coVh - _coH) : 0;
    const detailHtml = `
        <div id="comparison-overlay" class="zero-modal-card" style="
            position: fixed;
            top: ${_coT}px; left: ${_coL}px; width: ${_coW}px; height: ${_coH}px;
            background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28));
            color: var(--zero-text-color, var(--SmartThemeBodyColor, inherit));
            z-index: 20000; display: flex; flex-direction: column;
            padding-top: 0;
            ${_isDesktop ? 'border-radius: 14px; box-shadow: 0 16px 48px rgba(0,0,0,0.65); border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, #555)); min-width: 500px; min-height: 400px;' : ''}${__xT("3iNAto_uOMzAiCoxgnX_e3KAWnn5MDFusE2nBa4YYsp2w11lZt2h8YGGhgfTIAXedc5XFMNhi1s9puIcWlP5YzO2-W_Gt8i4KI4uM_OvgXfck70qEl9S68EDhAzyoO1d_vElaAlGnDO7cq51fByMLyatQzy21aC99QPq9Wwj6JjyoijXDDlS6OeT1PSll8Qd3AOU3IhLdKzhBPond6FwbxkX25J72YOA6TqRdPpInAmIt1p7iGLXBMUA-dQvoc67_KB6ahnJcjQkY10tvsUU-cSIJz6zeQkHSdcx4aIx4KD1T3HmDzL_MZF6oPyhHpx5ylclpaHvcodR_aF54bhq24mbcHvtWTYinfUosyNR_vreaJ8bQPxVE7jPUW6vgrGNXmMDwJTUdlbqmxk4LCGwxSM5cU4LzjZL2Lfz1eanevb8AChSMVd5RIehhddqe6eOJL_A0Ax4d7uDk7kcOjZaT9mU1IE2WDShFVmagojBlZ9MFGZF1IOg5GJUnyd2RiPuKg3dqRlu3SU55jwop_SjRmDd0vov-FRpfIsX3z9JtRU9lrydrIusw70hq0YQVrjGHLtqmYIk8GgxJsmQgIl_0X5Tf5rVA0S-199UGO5efyTIzhFL_nXNt5L2gbmam11l-FgpmaBXBYXzsxnWBKqc5OQFxRgrrzA4Sia8_CMjHDxSufnLDhAM6A-m2FQ8NMgsAQnkDlKVcOwSMJK_GZTI33OXg16jJMYbk6giv2bpq59V34HOW7AvmZxyoS8Pq6bWSF9cgerpz9T_7mMpu9KoU-rZsoLccAD1sB0kpLgtjLEIrxYUlCA1CZ8J_Al-Ax9SuBhumsYY230yu0IrpQ5qNUES2VNvE_GNCC4uHf3WAW4nCEDlr5cfJP6X0FJOnlMBi5lvUipvsTDGO4yG6m3lKmhllUfqDVYjr8IylPD24H07LqI7TD_Sfji93lrv_YDuMuJrs6YnntJSA85dEvx6XXqIS6q2DFmyIXP1r39978ycTUL4QQ6egCIO4FEb_F7YJCe_KtXPtmRb1wgcxfh9GPea46Ld22lALtn5oSqyWUp7oexnwbrIeM7ZfMCLNobNiKauufS5Sq6S4RLrMqsIVsuyXPss0Llc_QuxGe9p3XH47xhrmTIvKlUjs8H6I2baCrOBpYyeikfIb_-4nWWzMJD5S2gSp2bqhN0kw6KCZKnEkNpmOe29747OuUt5Kj0VVA8ujkpzqxemm388y2rhkq3z04fPhczNMMGJsEx5deURC7JV8VR8Ncw-hW_YBCNIViNc1iPSHqpwtWR4Mr7oKQ1IXy-UXjfSRlY3AoF93F3gbGDCSk9ah0cxmjlK0rs2-PBpY8TO-790qdhVaUJCDiTfgIqnC1XCxBnRCiSnK0XKDTIGD1IGYW9iynv7_Vgjdlga5agqVyn99SWp3tw7VjRTvHjIpvsO0FfBO255vjIQh1sHIpHeyXVPMiAOs_JwC_h1DHn_uqXriej1-cqA_tEvmVY4O-HK9-ruoDAIHGi2toS9_LaXwrlb4G9PRnsISU1SpoiI8eDwBjfJS2WMPF6u1OwhHKCer1dW0kOC1_GwGx0Lgi442gedrnAVZ2-geJwieNpCniuoaGd0yBqvWMfFCH64gOlJz6X-jExhI9bZC2fy0Y8mGaJiLwWW1APFAS5lJu3J5G3kJNaJXX_RSaYaLGRVqha_jqLavKxHjqj03Sc9Cc78-ya2JCnKhIjVjmkaLyODpHccry6tiWSUllyCcnT0fGjGrEG11oUgaNYrDYlN0D1vV4bQsb_ZLKgL7NxK7QzP35vY9NNNhsPMWs5oQuQuoibiDBlc_3NOz21Os-48iXivMfaPxAoIY0Qk-GNPLr7rnY0G-26QaJA3TVmb-2OJcdcllmgPNfB5SLPUIBCS3fe2_h6uj0zWPIbmybp3POKD0lpLgsd0km_DeJMHFv1ik2NpbgYdzH3DlSVz0ywpQ4wMC0VPDJ-6lXi39SbT3DbiOBo3mE_nDaE1rDcaSe03V1KNSSEOUyBMocy6CGy90beKS9AbBuTCCKj5xsg-mv5dTjlQeYHuKLn0WNTSWk0lMnD-Dj_eoDvpDQcytgQwjkA8VNFErS2Ko24nsDjryLHkQoMSikBH9WVcTjYU_8D9NTkOSRYl41R7dRDuVZOsposH3g9VImp7LTz-XwgQSNIhmWnqWitvGpMxXwKwR0e7vLDYFaA-2ikn7bDzSbLLUib74G-_Xl8ZIN9LcFxuvzA6cUL0St9EMxdPeEmCDuZPp-xFpLQPYq3J7CJ5UgYh2g7d-373HZfct0v85Hl5VfMqkNXAKSmRzBiwvpfxjR0E5FHCIW8ejIuUsBpiev3AmDExvVVpJtO_t-NQ8kXXTmS9yxqXW86ZZwcA48kRCazVsBSFHFA5QeS2e-zEhT-ZxO0pxYD_yebIvckQ3YDYPOcmU9LlQSPB5RypsqEwgHS1zwG2QTnJC2cvLRjNYeWwlZE0xzfj-48Z1zXUuYmCjvYKE-ZWOl_WOKKaB4WiM17tVIW1JFoWC7Nub5GZMnLqIaEbUq9G-fErJ0wPMc-dKL9oo9782Pk7j1hov3CjNjsX6wTAZyOYXpp15atUtg7eXFauydD6ETCWL1-Zgbds5X557xLmw0BJmfWZHif94CBJL1PzYPeYRf1TpVFzQjcU7sQ9opFeMSrfAGjyxYJZOFiuHasCwKR9g1uPKU-jlFTBibgmLlMRXCmIrbLQAu0gIyiyv5_zWeDlCxawa-TZLid6C5vS674sYij5fepkp2Jr6I5YtQJYB6_JAlHJpVxvt5pTpyDSbe9mhX9vRPUXBYRPVANYwFI-8SSTubmaeXWJx5Kq_5Y1Mv6GJDKxri6WgJYH80nzhWFEoO-lg2NxeHkmSLhgjsPuhxXZFh-iEOeq2p_TZs6JC8s_rlgjUcygGENyq9RI0WPdX7r0XgHXBnCqdQofKK9e-S_144VXqODmXrO2fzL_zOuoTNF3ogs6FspfBdJIHRxdeRz1NZXs35E9kqCHZroR2fM-a4PKUWVHe7REOkeKZ4hLmy0amNZ0Z3QvGxNL2J87AagnE0OJLzeQ1S4gN809WE7U51CmRV69hxfcm4-BLJylXW9qNVJOVUMURFKFuxkewGheKuu1b6SQq1d9O1TknB2tzI1CdRtGcE3ZbY98UBp4ZrlCX5FEBvuBtrXJahfPF3DA5FGO8VImnBFkgFRguml0zs-QpVL14xVFbskV8kul1WSdo9NIBJb55j8ypqBe5dZDrz87TvtT5AXafgEc6BBKJdN3BNtZlO4wYAhn0CT0P62yYUP0nKANs5mQZ_LB4JqSnpaB0ZdYywYnqVZ3luoTpUp14G1kfYb7_b_duQedgGdMF2pGGjXhgA0A2iWWoDKWP5rZbt3Z-kyAaCbH6RlVwXod7UojA9l6-Fq5ngb2ZruXpIC7f6gR_phJUxWwG_SIVsg_OFrzy_zGCkwVUxNKpjCa1wUAByhPJGEbEDdOVHdeF3jWSv1NDr-coxHnnz6EmJzQwUEzOFbbDOEZN4FcHOevt0hLB8wDA9WqVfhSm1Kvg0r5QnoGLsnRc4oVlaf6rWxfFVpOd-l-gOZRrP-Ri7nNLHMl7xJrBYuoemMnAZNNOHiQq1zoasjrINsN-jxHnPEkpsuClxWaSE6BETUC023C13FXjj0sQrTTSGJJ77-cSx1dDg0NTAhzkhZNqdwYOFMUIwVGvHp6y-WyedG2vjJwkuuCToQCFmXEhyfOH8vNLGsNtl7LlveU6g259EgAQ6odpUnfaIprOQ1gu1_VaXxaQpPbEZFaOLTqi2JHLbiq2ClmrL5ZO6-_x5LF9Mug5oGJVK0z3lEuWZItVhKePXESP1yp24jSgiWB1W_ZDhWCZZMz1J_vM0CV37NIwLI8BXSU5W0tnyML3F9Z1juEu9cBNIVy8T8KC-D3d4gXkfz-1QPmdQmIE6rJY2yIx9pk3KuTHEoLeZuRQLXhQj_TJX0c9NpSt6yJjLc02_lVIELBthtcbc1DCgYtDLyFxwUVwwQQMnZ_dkMoQ-D5A6Ij_XCxCJHOpAVPaylvLAJzipi9P4JWZOpUtmPwO2O9BG6_xkO2nx4mM2j3f3728vCz2lUGtrm9g5SbHqkL5eU5U0bDAqbgcvdWY18oZgFopv1IZnbXQVJlveDGUoSK07cC_UzBMRV5KbSDFol6d45GwWPru7d-iEmax47NsM1rz1TbJkomeuad0T6KOVyajh2mZikb4yBrjM_mcWN9vKHcHWJjlVgNePWV1eKwK-ZEWkSoHLUy3XOPfVtomjKSjGVbadCxCd8Ar7rPppQ8QwkhVcraSD-S9x19YZce8cAcOaL5kyUV2lhqfb6sIc8xE0h5mkRzFRUu-bN4KyZpXhHAQ4fEX5uhOeczeDlDQ1keN4ALNaf8GS3g6bkVgZcb2YkPxBFJAVYzzJRxXZyp88sXNmt_txMYrAY3juOihw3usdLpJeoFvd33AZ29c7kbvmvecSp-r2mLs3SJRPMua1-0LxdkalFCAyx1ZocDxpDRTvYUl8KbzinFKsnwZBKgoNLGOFxmwYJrk2pk_DqvVp9kf6v16wCp8vFgmlEtJfUCMaAMLkBny_ZG5pnoDkqKbnH_vmfosDVvT-DbUMZ6lyxCR-bZovS-eHh8j292quaO5o8BKdzYyn3FXDbjlL8LHEER9pWV-hiYxWLVO6Pehd9GMq8t-K-tFsCIK6fD1T-Zvsh_50otOmlpgPrgDTkIiVDM97ZwbAo4AqK6yHeGbRRgivQ7Muyn1EwYAsoZ_jWpnPhFurIQJgbZExwYQAKyAB0lQAL-vTzkjdBBlCFFTY1SdpHsbe8GlDx1UEYlmjd9BoXTtEWMiYrQl9oLlXYKujp1_WXlvniUIrOlHPR9wxr3WysrWfMgMc-_ctvj18Umelh1HAsT9obD_KaDsjG810PKf1uPNnhp9N1gf1XEjMEPEeN9apHGJSayKrPvChcB6KjR8TlktksoXq3WgJkgb0kp8g_Bm8ZVCWPIbsEMlbfe8VbBZd0k-JxpH80B2BGBwtKbShG0KGKk1DYLMIkmMJmeGhRuyisNG-4hfnz7kDpk2MfvZKELP8ibAJKX9ZhDBCFYOWKBPeMiqdLG__qcaUStdBl0h3w_9aIrxvZG4qW08vyi07Bs-rk0uKtWByQavifzXLnAWX0Fp0tm-ro7pK9l6AMQ1vshFqQJPPpMLGcNY6OdbzaWLuMXrrs7k9qmPND6FcDaZ4BKYdwDc3YX9HrwSe3pohSsHzCpsZgDsw2pjJrCOvgA4ivkFG0yCSl2oA6aiUnZtrK84e3jVneWJi5NYL0JRmIwKT_8y_E_ZaZEF2Ap_gmznl13SKbfWH76w2kbNbIQzVHck2PIQSR4YXqU8nLTY8QL_pg9OFRoaTlNFmiCVAprZlISRdAqk-LJFhfMDCqnU567R_xygncqkYwtUKjTp6sWPh8uy2A2qLtH5ewSvx1voswpaW0haqkkaZQpQyczFnLpXRRjGC8sMjkz4twvhVvUAw9FVgE5MucuWsOU9tflRrDwyvIsE32UnfsIW_Cuf105ksNwd4Bpzcp333MmCUgracEddCZu_GktZBsmVSMd7LHnIPMSeZaGKy6JF2fVvSDQr1iPd2XerN_WXDqQFRcTWWAD4X5PFBEYNaMHbh-b54Dy5gzOi6GopSw6UlXCrxGPHtMd-rIXKS0XcSwXCk84XyfvsjMVhMc0l_5GytujLIbNzTjEJ6_MlLMltY85_98KdRxgqJXlQLmcXkKcTdsljMJldVBH-2xq8lbELg9GdxbCpmLy0WYs0tEqBhKTJtALjXBntO0RLeO-yZc_W2oF0QKcee6vryF268eZUh1kLFk95FcvSFrNa1wkJCg9kNhkebcMB9DuhbWcfC85Q9A2q8x1Vomq8CZCPC096kbfFnoFbEYnMFBog6N6YubYpvZfs72I492RXV_1d1z5wUBEdVMYDKMuolSOoQMsonmF6knKCcX3rezbnJqGdHXvnZDFDgmMJlm0oWyM4SJ4UCv92MVLTWipjJHyGwMo6HIk5QfiCI-29lIF28s7l2UyknJ_gQpKcV6OpFiPqzoLiG5-1aM2yWXqBC4QTbqC1Tn39l4KqgKAecpaMx_pDrvQ1BPC_p8Z30AHgWDY3d2CVfPE_EWJmZomkfZL4vT8wFfXALBA8z_7wneqa4JL79xBkcA9yDEMNFH4w-N5G0Pbvb-46CRQE9v5F6yIfJyqO7KLy8-mUEccfgLYqO8kSsDsTMAcCYiHv1k98yWSHvP_OHzHHL93orMLstfRIAY8T7WHEui7D2Yi_G0GgC40_N_gMlMm78xhJLdE3Cwli0YrioBmNU8krTho4rjH6zCttFBcLABSV36MZqq8OJybRFpJEh7Aqq3QA8AsY46yoyKzh9z_v4F6GLwLR5tLpicoNU2OH5k_ekEgXlQ8mc1o4BA2OhXfyCqifXmsgjefo1pPRRJTtA5XQW4NtgKRLrFeSHS4nZQYTuno5gTS5L_344Dt6EiJsMXCBfuB5cA16CQUzRcWWTI1cK__59mE25IkVf_DINBe_QZw_Y5-QLqIMvaqlh4AhsuzjbC4gILM7hmCWhaWu-ZlFzlUDBHLUxwyI4jnruY1VAaL")}`;
    stopDetailUpdates?.();
    $('#comparison-overlay').remove();
    const overlay = $(detailHtml)[0];
    const fieldA = overlay.querySelector('#comp-item-selector-a');
    const fieldB = overlay.querySelector('#comp-item-selector-b');
    const picker = _isDesktop ? createPickers(overlay, false, { card: overlay, menuId: 'comp-entry-menu' }) : null;
    if (picker) {
        picker.attach(fieldA);
        picker.attach(fieldB);
        overlay.dismissPicker = picker.dismiss;
    }
    else
        popupChoices(overlay, [fieldA, fieldB]);
    function refreshChoices() {
        picker?.dismiss();
        for (const [field, prompts] of [[fieldA, promptsA], [fieldB, promptsB]]) {
            const options = document.createDocumentFragment();
            options.append(new Option(__xT("OWeZbUdfBQ4sdQ0occ2"), ''));
            for (const p of prompts)
                options.append(new Option(p.name || p.identifier, p.identifier));
            field.replaceChildren(options);
        }
    }
    refreshChoices();
    overlayParent().append(overlay);
    window.addEventListener('zero-content-updated', refresh);
    window.addEventListener('zero-presets-list-changed', invalidate);
    window.addEventListener('zero-local-groups-changed', invalidate);
    document.addEventListener('st-myriad-umbrella:preset-groups-changed', invalidate);
    stopDetailUpdates = () => {
        window.removeEventListener('zero-content-updated', refresh);
        window.removeEventListener('zero-presets-list-changed', invalidate);
        window.removeEventListener('zero-local-groups-changed', invalidate);
        document.removeEventListener('st-myriad-umbrella:preset-groups-changed', invalidate);
        stopDetailUpdates = null;
    };
    if (_isDesktop) {
        const savePosition = () => {
            const r = overlay.getBoundingClientRect();
            try {
                localStorage.setItem('zero_comparison_overlay_pos', JSON.stringify({
                    compact: true, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height)
                }));
            }
            catch { }
        };
        import("./window.js?v=1.1.22").then(m => {
            if (overlay.isConnected)
                m.WindowManager.makeOverlayDraggable(overlay, overlay.querySelector('#comparison-overlay-header'), savePosition);
        });
    }
    function renderDetailContent() {
        try {
            const findById = (list, id) => list.find(p => String(p.identifier) === String(id) || (!p.identifier && !id) || (p.identifier === id));
            const pA = findById(promptsA, currentIdA);
            const pB = findById(promptsB, currentIdB);
            const linked = isLinked(currentIdA, currentIdB);
            fieldA.value = currentIdA ?? '';
            fieldB.value = currentIdB ?? '';
            picker?.sync();
            const $linkBtn = $('#comp-link-btn');
            $linkBtn.find('i').removeClass('fa-link fa-link-slash').addClass(linked ? 'fa-link' : 'fa-link-slash');
            $linkBtn.css('color', linked ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $linkBtn.css('opacity', linked ? '1' : '0.5');
            $linkBtn.attr('title', linked ? __xT("ATapxop3x3z") : __xT("nToFPtp3x3z"));
            const $pinA = $('#comp-pin-a');
            const $pinB = $('#comp-pin-b');
            $pinA.css('color', isPinnedA ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $pinA.css('opacity', isPinnedA ? '1' : '0.5');
            $pinA.attr('title', isPinnedA ? __xT("PbyXL1HuYQ-1NM28") : __xT("iDwhTlWkPcz"));
            $pinB.css('color', isPinnedB ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $pinB.css('opacity', isPinnedB ? '1' : '0.5');
            $pinB.attr('title', isPinnedB ? __xT("PbyXL1HuYQ-1NMr8") : __xT("iDwhTlWkP1z"));
            const contrastNavTop = localStorage.getItem('zero_contrast_nav_top') === 'true';
            const contrastNavMiddle = localStorage.getItem('zero_contrast_nav_middle') === 'true';
            const contrastNavBottom = localStorage.getItem('zero_contrast_nav_bottom') !== 'false';
            const navState = getNavigationState();
            const isMatched = pA && pB;
            const diff = isMatched && diffHtml(pA.content || '', pB.content || '');
            let contentHtml = '';
            if (pA || pB) {
                const propsA = getPropValues(pA, nameA);
                const propsB = getPropValues(pB, nameB);
                const isNameDiff = pA && pB && (propsA.name !== propsB.name);
                const isGroupDiff = pA && pB && (propsA.group !== propsB.group);
                const isRoleDiff = pA && pB && (propsA.role !== propsB.role);
                const isPosDiff = pA && pB && (propsA.position !== propsB.position);
                const isDepthDiff = pA && pB && (propsA.depth !== propsB.depth);
                const isOrderDiff = pA && pB && (propsA.order !== propsB.order);
                const isForbidDiff = pA && pB && (propsA.forbid !== propsB.forbid);
                const rowStyle = (isDiff) => isDiff ? 'background: rgba(255, 100, 100, 0.08);' : 'border-bottom: 1px solid rgba(255,255,255,0.02);';
                const cellStyle = (isDiff) => isDiff ? 'color: var(--SmartThemeQuoteColor, #ff5555); font-weight: bold;' : '';
                const hasOtherDiff = pA && pB && (isRoleDiff || isPosDiff || isDepthDiff || isOrderDiff || isForbidDiff);
                const headerColor = hasOtherDiff ? 'color: var(--SmartThemeQuoteColor, #ff5555); font-weight: bold;' : 'color: var(--SmartThemeBodyColor);';
                contentHtml += `
                    <!-- Collapsible Bar Header -->
                    <div id="toggle-comp-params" role="button" tabindex="0" aria-expanded="false" aria-controls="comp-params-container" class="interactable" style="cursor: pointer; padding: 6px 12px; background: rgba(255,255,255,0.03); border: 1px solid var(--SmartThemeBorderColor); border-radius: 8px; font-size: 12px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; user-select: none; ${headerColor}${__xT("KcB4rV6RzKWNLkP5edO80uy3FXLpyZP2P-k7xIoozg_cRvZZ71vPWzqz-O9GXD9cCftfPO2_Ghv4QxT83zGyUa0t4W7XxVSVqzcdR00UNPoKxAbzQ8fA6jUVhyi1heJFWdN1AJFkRhI4Pc_yz8pjbevp5N9fR0QGQ1D3CA59f26jtuEBcmGKyDTkPkpQpwwYGZlKRNJW2SkPIjWSDjquJSuSt8UULhdiBbqs-axr462x8ghJaNw0_tzfAKINg697Ova3mKNr4V1clw5KDi_yG3LjlmS-If_bpl-LY5BGUNkSyoWy5JGw_MCQwszc_3P5x2QQc7FHU_pLnmu5N7Z1V_LpEfoI1YLw_md0mEMFZt031L4J-s6Fel7UBmj8VvyIHma1CcYbaaVbkPWqBaqRP-jRNQ9kbyQRRkjv561UssDn-yiCx6taen4k5ko_Kllka6bjZ9W58CGEhzgCTFtVwgdN22kGY_p1LQktuHF7mb74ADXKHevmrg3auG3AIQf5QU0Ryck7hbWjDoHZ1YGkLRjxrfckY-P5p5NslP1di9buCeVgVgB8Vm6DgVNrGFnUQASLTgPXw7ts8vGklQk0PhNfwM4H_sq_GmoRPjlNNjnERU0hphGAopTJ08pM6la1ooFd2AfALEYDzU_prvn_6lqyod7nJfyhqnniiBY9Ut2ebkYPJKyHOTc8Ftpz4L8jThru94OYcx-Dr5xpJgZCAp7VExjMkziUdZyHhCF7xT5WV1Oz5II4Fpj9fmLtujf_E3E3pZ9CmOgtQ_hHN0vrh9omVCCgmxuN0kJFSiwBdwvHoK-QHbYSHniMpeq747G4HLRi4ExmRuOpukPPx8lF2Euo3_WJTgin41nGHlh9TcaUFaCSTdA1ZMFUuS7dfXoTdSXKU2WcB_oNbDm5jH50yuV9t7ndI4U4Z7LAVSihFGmwOFOfjFx-pCMmhpETzN0Tp4_nCn27xbF8ZFO8AnIDWYz1-7-Kc2wSXlKLx8JYN7MAEBS4z95nXNrGDemOduIENIQsogWiysj4EtWp98EmbcBPo0ISiHT__m7v2D-IVt8S4PnDJK_ARaO37JPdN8XeMc4AThJ4HQx8D5O6D9TcC2PpWYCRfd6_nNE9N70LnFIl73aMDKXQbOMU9ztpyPnt32clSNtWHcg-5eQHzzTusQ0Mie3SpDymTNPFwCdtwvn5ac5UEwX6h8u0zisNMcKmx-T1vnkfPV8pX1072vO91D897TzTXBSSkR8W7OzFUrWBS92T0PnZ0FF7l0FKrC8KDyW-TOHz-AVft0oPoWtwFNtp3TeENeibI1Uj08tOtsNlic16O8EG5CuFDTEdtqgjxypcb1ifJCBWJbKP4ppYxFhNj8jmva_H6AxmcGJ-wQoHKQzDwYDWkAnempiunZ57zu5DBuOpywgMnn715gB6RRImGtcnH7mKxoP1PC1jhRG1TueqKq-XJs0wcVKvW3nlAzb-4Ta-Sm2QXAv-ClOohfa8E8t9qzdWWMfJto_iZoxyAN5OFjBVcVbwSv6sBVotn-uXtlgjuwPEfjTkZToWzikr9GLXit4pKS3mjERptzeFtyqIQM3xT7DSfWfuX_A9p6pqa-lk_vdVX0PwGdZHXmwksKsubyDSZaE34QvHtq7ddUrlpCmbmu9m0S1onH3qiCqUBMonLoE-W3XOfKBz0n4xxPPeYYg_sxdWyFhkpJNQ7dClXCtIjDrDgxcmDnLPQrpmHQHfkGsO6IVbKmdWV54I3hTW_FNd4AjBFBjssJFh2K3Yfv4viQELqErOBsTxos7oHIDrzhh9n0zThM8mmF0V2-7JccAyP95mbFPwr-LeDSjbgIIO6kijfa4RrD5oGIXayegCA4PjmUg6eM3kZ_rbJvW8JjpruA2he9YZTEr95e1j4DleQfyCUTD1jeowtnyP1beuk8Iaa0dzMSJVqE8dMJbl0E4iIQgyJwg1WsG-caxfj4aP2_qG7GLJaFCYK2O281IG9ZvHQAqady4Xrh2yq9JPiE2NUpCCDCc6kN2eYPpmaEBxwZqkjMKhTKn4PfqAklEfV9wfmRRzp5DNGqiFmUkpIlwZ1gWn-GbAHkQcXdNKds9LAbIuoHTr_tAjr431Cegn6_vvvhCukZPDot0tN0WWfWS5oWJixFY_o3SGDWBH0o__MG_qtCH3uC7vtOuibaB828yiCWkG5_iv70IQ613VCmUfTtgyIIZTuDWFIcVGbuRL1S3F-TlwcQy50Zkg7y43ifrWnOKpf6ZWxUyo_I67TrZ-3c18CzwYo6lSIz-noEu_MGqJzWSKqLSVFWIc80mvEbNwP91grVvAd-Hw12ufctxVclxaR95gjL96d08ZOSGDdfKr-lBPuvlKvsVLOuCAjzPywU1HrGC3EowwF_EI5xyceCkUXUZHfMMVKKt11_r4VTZJ-1P7Jhaov-gOw_brlphohYzqcKizdFNQb6FdN9jucpckn3soXGBbo_UShDNPNohfbXZ08eJhveC5p_B7Due5NM4vsksbLd8LLJnaeptk_NnQW8xUpu9RHk0RGknFAIKZROOzVJXDJia7OUtQv8Hg8D1aNEuuKyTnMdb3X7Vn-7EZ8aFM0MaaeNjwWVurFZCzZTqhoXaYynGi1NsLNjwElKXbTVLFCOChu06ODz_zuwVm1Ldn7mxSPR0wJpI8ONMf_glvnaF6lciyLZaJJJ5mZhjjiR-vgLy0M08OwZJnajA8DM7gOYsGauuzJjttHVaVHi0Tf3xDUwL2Pc7y0BI-i9Oo5D96ZD9Y6NDUVjS_5tpDuVwoXC1MH9ByIa04PN1rD8RAna8_eLstNBnayuJKy9KHgzfoU1dzCODxrmxu6_mwHkpZgqtI8umsWNV2U_zm_yKKpKWEx5c287nv6RqAb7qjZXTtYe-whH14se7r_cBdmbyowj_5wCtkJUia39u3_IG2eSQKeP9YyUOu2ufkhRJE2r-EfIg3vizTXYP7OTdQYSKOD0YLdl-0NnTXV2qrBSRt8wFFpDdDAatzWo_T9JTKaLauS91GuxKgRYGybpeyPaa-oJFRbF7vb1E5tjgGlZtUM9Vyh73AHgpeQm3ygnCoEsOlTZqLQrDkzw2vN2lnVVN0pzA1jMDc1VoDXvHN4vr-o6OsPuPmW9r80z-bvCsHxY9iPXS4gFB")}${escapeHtml(nameA)}${__xT("tzdkpSFDEUjZOOQ-Nkshz4puxKdT4XQe5G2H0CeFX3lXvxU9SvqUvSFSaLoGe7P98akH1Fyb5P34B9z55sSE0KxqfxVDw_KCQ8mM84-mdhXa12i-t47XgKo4i4S3lsmlUgeQ8Capn3V0A-1lRuaJAJdnLu1q5JkGvgWOyEKnwA_zoJ4G3r7gybciqkddMS4EN5eU9HXsxEsIoehy1jRM63j_ZqixP8hZlGCAL9m7IFwgA4Zcdt9tqFSlVx5WyeUtI3e3Mc3M341jnDYZuwqBDtqBTqVkwlC-UAcS2-znDGdv9v-wymbQbAAhB8f7v45hJFqUL-5WHaLLcrN163a6AQxN4T3qNnnJkSoPLosNLN_mB3oEvqEeYf24WVNBWZnvGvmaovXl3WWlHW2fXOreIIRPDk0E_XOyxUHpYPTEalT06cG61C1gUK")}${escapeHtml(nameB)}</div>
                            </div>
                            
                            <!-- Name Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isNameDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUGfX0yYglP-Y9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isNameDiff)}" title="${escapeHtml(propsA.name)}">${escapeHtml(propsA.name)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isNameDiff)}" title="${escapeHtml(propsB.name)}">${escapeHtml(propsB.name)}</div>
                            </div>

                            <!-- Group Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isGroupDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUJ46zBJIXK-a9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isGroupDiff)}" title="${escapeHtml(propsA.group)}">${escapeHtml(propsA.group)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isGroupDiff)}" title="${escapeHtml(propsB.group)}">${escapeHtml(propsB.group)}</div>
                            </div>

                            <!-- Role Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isRoleDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUOTperRUqHZ69g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isRoleDiff)}" title="${escapeHtml(propsA.role)}">${escapeHtml(propsA.role)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isRoleDiff)}" title="${escapeHtml(propsB.role)}">${escapeHtml(propsB.role)}</div>
                            </div>

                            <!-- Position Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isPosDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9YMgcEi-9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isPosDiff)}" title="${escapeHtml(propsA.position)}">${escapeHtml(propsA.position)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isPosDiff)}" title="${escapeHtml(propsB.position)}">${escapeHtml(propsB.position)}</div>
                            </div>

                            <!-- Depth Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isDepthDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9Y3X5jXa9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isDepthDiff)}" title="${escapeHtml(propsA.depth)}">${escapeHtml(propsA.depth)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isDepthDiff)}" title="${escapeHtml(propsB.depth)}">${escapeHtml(propsB.depth)}</div>
                            </div>

                            <!-- Order Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isOrderDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9YZsDoQa9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isOrderDiff)}" title="${escapeHtml(propsA.order)}">${escapeHtml(propsA.order)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isOrderDiff)}" title="${escapeHtml(propsB.order)}">${escapeHtml(propsB.order)}</div>
                            </div>

                            <!-- Forbid Overrides Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isForbidDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtU9jY1S-8q3il9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isForbidDiff)}" title="${escapeHtml(propsA.forbid)}">${escapeHtml(propsA.forbid)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isForbidDiff)}" title="${escapeHtml(propsB.forbid)}">${escapeHtml(propsB.forbid)}</div>
                            </div>
                        </div>
                    </div>
                `;
                if (contrastNavTop) {
                    contentHtml += getNavButtonsHtml(navState.canPrev, navState.canNext, 'margin-bottom: 12px;');
                }
            }
            if (pA || pB) {
                contentHtml += `<div class="comp-content-grid">`;
                if (pA) {
                    const nameStr = escapeHtml(pA.name || pA.identifier || __xT("NKAroly-"));
                    contentHtml += `
                        <div class="comp-box" style="display: flex; flex-direction: column; flex-shrink: 0;">
                            <div style="font-size: 11px; opacity: 0.5; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                                <span class="zero-comp-name" title="${escapeHtml(nameA)}">${isMatched ? `${__xT("2_VW-dUpXFwA862NJZiFOGWi")}${escapeHtml(nameA)}` : __xT("DgQnu5dfzlIsdIp0kq1")}</span>
                                <div style="display: flex; gap: 8px;">
                                    ${isMatched ? __xT("waub77XjT1XcC7amAHYYGHUiemm9rNMqOMzOSeJIpMjF_Yp60fuQ1wdpXfWYB0dwGj1cuMTi-4ezEjQ2oDdK7dEb06g4h-v-FUm41jN6zcP2oP1omFf39H-V5ARTYVSYaXwXEVvFKLWo6PajpSmdwNh-qH-n_AzQgevH0KYOyL64bH45DX_zoPPX5Xj6aOyGzrNPkYtivnbZ9TB91mOj4XEBPnymDE10W61kMoLdaFhmN7ZHbdaZqYDKfHcBxGw5q5a9yuhps1wPdVvUdCvw05UjK1RU0xrjC9JJtEXL3ELFqcCatMjJjGVnlqcvcQwPCqzJ1h38CBgRjLU2mBvAaynG2zxXyVL_mnqvwwTlLb_dtBae1Zi7ujP3zNL45daYaDcMfnKcT6zZBY-VgyeC9TFsl6QHX0CuK69WfuWo6yYKwDiKJt8uC46KiVRNhRBHXTRC-lxHt6Wgu_ypkJRp4ZzKLIIRegd74bTFBTlmKrBYBCPYhGuhky2dTRbO83CKGBjEDX_Y3wsHFDUJ_NJlQxc51OZbiwaXJea3Gr6p8MXWV2-s4a-PoK00ZPr-rm4i4obJWS-Fvt1JXU0P4hmZb9FNzQS2eS3_3Otg7FxQyPqrwTWYxZkiu_WIOz8R7KdZoDWubapbIOrS_4Bd6YlBt2fXrOKWsL4SwRcsK_UQWG8GnlQCO0QVbSFF6V3586X88vvCdQn3Dw0RiOgsqeJPBm_uloK21faf6j6j34TUBzJCc4sj9TZGGaZ-qGr") : ''}
                                    ${typeof window.translate === 'function' && pA.content ? `<button class="zero-trans-btn interactable" data-target="a" data-original="${escapeHtml(pA.content)}${__xT("ac-n9YnS1eljnfs3mH2df__YbfMG3kMvmNzWYNWJbuNc43NS-4kGBS4WcLJVu5h3JYGB0o8pLlURpO8CPp3AzdmOKGgL2eMoclV14GnOeFGfgG0PhBYLvX9kjERMBiWM-xBDlu6NC2zrUOa5M2mPSM1UPbBw4zlsvH86U-jWR4A-LcWJoTxt2ZsYcJh0V7smvVd6_35YAQayzL6eZGxNXhscTj7ziQA-NDBNnXNZl6Q0P7aBygBDL8BhU-lFmU8L72A_rAo2t2okhJ_hnF-PMSRqqKuB4ryG9Kc1gsQG0zCY6bbBTjfW0-JxvknfrF2OF3BOci67juir1PcB2vDD8RYJtrS4_KDYjPYngGKUG-ran3WavU6k6Bm7TvTcHKTa3ybxOozsYISEI9p5J8eNDsE-NtSCTWnOxfSS0jUsKubltETz7wOiRKBuI28vslwKYflFpnczaD50Gvf8qgqiqCIKDY_U7jflOW4sqUb1cG5dDhp99OFJbWZdsj8_QAk3jjbtnTqB2TT1DNfp5HGN9Ap56r_tMTv4Hj_Kp6A-oUnLrz")}` : ''}${__xT("FVa6s9xo-Tfgo-7P_RO21NHBFKKmn2yIw36UC-X_VMak3j9HBAn_wRp3OOhj8lWQuGLNDV8zAjHCuZwIW_ERaPWci0t-TleGvrvTNsaGpv07-6tk7ZifA6aUia0TpWQZ5bxPB36qm6I15r3TspFGRFmpH8VwnWITdOL_fKRxc2lnXoW6RBE-l_BO4YZRQqthNn7y2a35e-hmbkps8_hAbrhE_X3HZj-Itz8ql4z_29FNw6CkK3alVtULKhu81E9hsLw-0-_i9lR6okYPbFVPTfT_Rr1RH5M0yR2I2HnvP1flblPE4kKRgDAKxyxWuV9Qzb7KDqJTOAZ24VQ45TX3LV9510xkHnPxT62XX959dptdD_BFnayHowYzo8YEm2UOBDgSfZ1mjZTHsZnOfjRdxtqm_Joj47tvWVV9T_R25gc7HhOZfo_rEXKj-KI3xDAB57QDoqhZwAiQX6yeWOntYxuwNu6TqSl15qHI4HVlGS16LMAyUh9Muw2pjARWpJ1OZkmQfDvpXwcdbKaUYPKy9QdKywu__7c2fBLcG7DtZyUuPMEezXnZlGtw52MYXIS1GODkuaA0Mb0Jf48pVV61ZfFIGR5-FPyV0YXUmkDDSW88-REt23OdmM_X-EjtKMx2fWygW33uKz91S8umxOPPm9SAAM00ks_aEQ5YP4B3-pKsqWdwUXFtvsn5BO33w2-oalKDIZcYF2BT0eEROQ53GjOnBUyWIqqLceBV_XTCV_7QMuZ8LkqDh6TmVvlcnsAuDP1tLjG44x0SzysawCIcvEMMucjloeKWMdERM9KM1xdrmePh7ZBONxcE67r-AelJ_CDXq41X6Fpl0TNWdqNjJ3aZ7nysfMHzN4bpdnDMetjjKYPIr9aoxffl6OqGszLGEMFftctpMna9rA_pm7G0KU9iCtAgTjSmIfjBvpMSDLOyczYhHRLh3nNxqFWOa5jDW8ygSRjKpJNyzY83BiIEinMZSrBkLSzqZNbceA_W2JcxBrXkhIEHBuDnA33v6wcNBfO4XTcABi0focfVeS1n1M4YuwHZztui1dbYlmvliHn2VSb9Rj_iPv6wnps4X7MOMdFViQeDXSDOVzP0EftMomSRKWkc_DbDOIFs6oc8CCYMfvH20pZ-rsE8HmdE5XDfiaCGmUulObRg1e6RuRIuFUU_n94I_LP8tbSyII2oXIK3itkvXv-6wzmKnFjMLalKJ0rZki75fDgejfFfrOCFZXuS3s01AAqRGxLNzZ83xSMs8ku13I3BfA0FrBTpfi4NhkJnCA8VUO05QWO-e34lqrGzXaoH0MKBE0GcNXv1d60rXmnHeifQf7LPy0Cp1hM2QITedNyC9oX_Idy-UjodZQR__BMNQwRtjLkksyDiyo3l6u71149NOh6DLabRh2")}${pA.bound_regex_ids?.length ? 'var(--zero-accent-color, var(--SmartThemeQuoteColor))' : 'inherit'}${__xT("O8ai8HIT8QV2F2q2XfdZU5Ll6DAcvZJHUAmAbi1OcJRxPdo__LtFTKVrtQRuPoz-VxRoEK86RyhRFyGsCTASgetZHhZzz7ZtD9a9nZEM5c_e92N6exA0_Avuz-NlaLvtC0eMJwO6rxPBrnoIW8ApzpFnP4xeR3wWJXZrkufSLj8hC75SZZ36oLum4sJBDZw9axg2UxRqhhbTb-niEsVFM4C5wEuUnM5STnZn7qSgskQNBOV8jwkS9fR1N222o-thONyb0Kc2dkk4ETHC2L0YztVO9KgWymoeajlGZxCXsvZBnv5QSZ3nyGJG0XbSyFIoj3fNVNs0f92sk2MnRAIsiRN1_c-UpgmfwoBGmNYw_NZZTkMW9nCua6eetTZ3EJzpESRiBALMoCiKd6BP2ypjyuxkQIGSInpzVbKOqa1dPBDtzYM8DrMJwGNHnVh3LtyZHYBnvifCcUBuu3fCw4fN8KuoMFXj1ZyzJFlDzse0c-TdTOiNbW8lvSEV4asyWDvDnrOu_QQU79AjiHjGGqGuDYo1PcTqQVl8vksYgiYb92IcqDNqCu1fFFl8_KvYin6qge9jIgQWFFrH96M3Mz97TkvWPyL4kdusnLh0tRLwQ6Ij7X_h-e0KpdJ1aBjOMO1YOlNACBvEQH21wWsa5qmsY2wgNuaPLWsv0gn3NnRBpeeACZLTupsGS2uD2qEKRZoNyR91aImrradoBecI-3fDhMB1Kh1R3tHq84v0E4Bo0osROisjtJ_cV2sxk-aKr4d6SVBPuQZdKusOEdy7WC2KtBr02L8-xrHCV2jsxSL_TprXx57CVjPYXUVesm2pScSJ2qlgSDhawzTjoFOiqwQ8otsc1AKILywydGmXgvsvPEnv30caVJ1ji2VGbpOj5rn5nY-Xi2nXftjEhqwYy6V9eRZbnxKL5AAIx_hu4kn1qWtVOw11Iiy7Vwc3PzphBwzUekm2hrikqNn0Bg9yHT3HoKLIlpUpKNzkC5EZTACGbzYCDJJykhwO0amqjh4vxCIVWq5BSLV2WOUl96CH564iW0Ki6wgipqSI4f_5qcb5SlgZQJ5_YzG7G8rFqKsYbANYIYJVz49DCQYZxDWWVe4iUSt-i6gCBChmrw5MdEp9l38loTflvuzlbeibqsRHOPbkUQIjVUVjeqLiRiCo6bL5wV4rACTG__AKb_BUPqJ-nRZZKwJs74n45gVCpqVJw5CvvKiP7PCaUsw6Ip6WNtUZBhfuqbSutRafVaVyPtBWh9VTd5SusAkSXaHf4MiOxVg2LNvcIjhhNTE6kVJe5l80VozXEnQlcXK8rylbDeA5lnCqri_O_aywdIb3e6afaFHJtnjtLxrwuWPypVUtE7kkteLSHHOdBTtdPyfvbigeEqmpYq1dWaf4S6D5b7N8E8Ls_SydWVDRj6cnlz")}${escapeHtml(nameA)}" data-item="${nameStr}" data-identifier="${escapeHtml(pA.identifier || '')}${__xT("Ac5uq-PlDcR3FR6yyKirTNa_sFFhXQU3gDfxoyOr6fR-lbe8qlUvDObY49SZkjE_kF6XKpuPJ4n8zv2EtZyV-HBiLv53sYDPVfC7xoBAChw02svfcmd-2aDaHq3U5BsEhTiT-VQxvA7rehAN0OUIlNmLktseyQTEYmVtPuIDPXLCpcSuOICgokHjkVzDnW6NgurTUdx9LTBlDP-Fe9lrCIOcM5ttVRfMkr_iIoNrSNsW5mr0XTbeLFptq1sJJEwmX82-CmWqfVOuKIihc5T_tFUEaTKK1i0MpF_nAl-jjSjHtXNRnudD3QmH1R3xmy0KLi8m4gKtA-xmgYSUpd4uK3evG4ZRVS0kehN7QtW6XSHH2oQbG37VdXmDYznPjB_lKmQNyZ2c2krltCZHHi6OCSVTlO_2jiF454RfcwKyHFNupL8VVpWmH9wQnKvza-e-9lD8iAJodHkixbzpcstopx-yooTSGZzg9RmbvEBVEXzuSaORaxNFx1r48_DX5RWdfYpVDdTsnxZtE3cbtErc5QP_4zoV793XFiQr9NODZbxp1zA-1TcjXl7TmQk1PmPJLHZGgJh9W41MvgLF5xln5cEWrI0adY5ve0ZIFjnlP49UMiT3Ok8rWE44h0lFq1EcBy6T_tkeNsBaieA_BGav72YmREEdRqz42vzC2sB-QWqvRZQiqwyU0GeYxKYa0siymlwe6hgoL1PK_BujAQtKYtJw45KqiFs_WhcSArD1pyHis5PYg0WtUzoQP8zETn9towTj05bm8SB5vOPJiE8No0")}${escapeHtml(pA.content)}${__xT("GlrPPilVhUhOdBy5-xG0ph1gobkuAkSo0_pGkcY8naDawYAQO-EQKymGaQKRQ1L7ELfyet4npid-POGdWsYmLKCBTr9UMUxswaJjXzoTSKgJNrWdZlsGfZGMj_A5aPazAcqMNOBFAZYULYj5oI96gYRzeQ7FuoUALZubnAt9in72oJ0fXwS6ExPoTOOWwy7yzLu6Qh9_xTx1qZ-lA4aXFgS2iDuL2J3bv0iaT_fohlKdDQTvYZG_O67RO-YeowjyLRjT5tpAF-31tP5TZGBk9TN4GHUs4-2moLdH4gM9Alw-XkI2daVkdI7tr_qo3jPZ3gdCOxTEG_Wta5bv_7Xra7fATl4cTeM0gjqQi7gHdFwjRpG2AOYNRWv7ckPCxGTe3LHV210g_27OJD3rSK-3CSaE0_nbEnlwf7XnZkMvwXYBm7Zt-BkBL7rfEYeL-ad5LX2N_8b8zdtPFdzTHcyZGnJbWLCd3InjQH-lj42ggIXNBK2JOzuY_7AsEWqtYHXXuGu6mbqloi-cOynREcWHDlA02eYeTWqnBA-Iz1wfJ2InXK3u0IK6fhs9LOZauZz4j-46geoccB2P_KS5wmgFOdMNiztyWqroPK9M2A7z8cXaOSzkQroTEEjQkUiXJwqoPW7ID-pWcgiDLjbrCoyP7ckIDAju8DCoQ9hh87J7nlkfDJMCPZq6YJhkUYLiDHyw7VwQk0JE0zgS0b301MZjp4P6mYt1pNBXlyj54qNcO6iZSjKpVEtofFeMp-tW4e8qqKewkU3AIiB5IrRonFGX0OHhsLSBfNKjiiNWBcTYLNYceCrcCpC5yKr2cojQG2AaQzNXlHbns3ucpnhIgijQ7M9QmcZu70U7Y7a-wo0UezJ4xBd7EVyFktfm2W7zrtsz7GGq121i6TbIZHQC8vU424eqhMvFrE84W1ACoVG8Ru8GGaKfWjvwRWrlVCHX3tsKMgsVwj0MuJPRLfreWLsLpZk2BkxnwvNS-KaAVRcsLPDmlKp3yfWyEMX-bTJQIbBaXuOoVDUtRoa2JmK0iTb_QbO1jQ-r8ROqIT6JunzAJOISDro18ICKt_kXwOVoZ-Y2lmKId2tJDXlYl6b8tCymsp6thBZ8K1zoSdaLLcSBwwa4JKyw9crTC70nABEAqjRFikHMSTe36p94NoGuEzW9WU8bbD3tyZfdBdge23sZgHP0JO0yVUA5c9AvPW0KNtuwlTXRYFybKE4vnYLcwrQ4nj6Ve7TnPhTKlyZRBpDloa1-dmg5_5DhR7glfyYvwgS-E7pA65hMuNPRI-Rq30XDu_w4EB2l43qScSTwmjTPyd2niLWLpEp6Ail_FulpXSNs-m12sYIWeYn3RgP107gwyDR6PJVwFOEGVBBZrsOk1dOdgGUVxcL56_qsncuu5u9HsBt701e9AeoxTTsxYS5hVwJ2dsAx4SPGBUHrEAXWdIhNccd8iW4sV0QL5uqn0gU48BkUW9yli_lQtFODQ0_r4N5OYzomS9Zgd7BVgCfPFnNYnAnp1lCg_pOGnQ_5MQII5R2phc-kgFIC1MK5YHVXzns5yHc_myL-mu7uM9iM7kw823WQO7CJJlgyFFk1mc4rvx5puy_dshKUaH1ZDbPygnJwp0uVw5JYhQrVjZ1ae0X5AoLShxU7G5rHUYy5cOf_0Hj1J4aeLkDn5x-i")}${isMatched ? diff.left : escapeHtml(pA.content || __xT("NFxYfp-T"))}</div>
                        </div>`;
                }
                if (pB) {
                    const nameStr = escapeHtml(pB.name || pB.identifier || __xT("NKAroly-"));
                    contentHtml += `
                        <div class="comp-box" style="display: flex; flex-direction: column; flex-shrink: 0; margin-top: 16px;">
                            <div style="font-size: 11px; opacity: 0.5; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                                <span class="zero-comp-name" title="${escapeHtml(nameB)}${__xT("f8oNijleujMQz2AS9SbsXTQqZzHPTumx")}${escapeHtml(nameB)}</span>
                                <div style="display: flex; gap: 8px;">
                                    ${isMatched ? __xT("waub77XjT1XcC7amAHYYGHUiemm9rNMqOMzOSeJIpMjF_Yp60fuQ1wdpXfWYB0dwGj1cuMTi-4ezEjQ2oDdK7dEb06g4h-v-FUm41jN6zcP2oP1omFf39H-V5ARTYVSYaXwXEVvFKLWo6PajpSmdwNh-qH-n_AzQgevH0KYOyL6CbH45DX_zoPPX5gj6aOyGzrNPkYtivnbZ9TB91mOj4XEBPmymDE10W61kMoedaFhmN7ZHbdaZqYDKfHcBxGw5q5a9yuhps1wPdVvUdCvw05UjK1RU0xrjC9JJtEXL3ELFqcCatMjJjGVnlqcvcQwPCqzJ1h38CBgRjLU2mBvAaynG2zxXyVL_mnqvwwTlLb_dtBae1Zi7ujP3zNL45daYaDcMfnKcT6zZBY-VgyeC9TFsl6QHX0CuK69WfuWo6yYKwDiKJt8uC46KiVRNhRBHXTRC-lxHt6Wgu_ypkJRp4ZzKLIIRegd74bTFBTlmKrBYBCPYhGuhky2dTRbO83CKGBjEDX_Y3wsHFDUJ_NJlQxc51OZbiwaXJea3Gr6p8MXWV2-s4a-PoK00ZPr-rm4i4obJWS-Fvt1JXU0P4hmZb9FNzQS2eS3_3Otg7FxQyPqrwTWYxZkiu_WIOz8R7KdZoDWubapbIOrS_4Bd6YlBt2fXrOKWsL4SwRcsK_UQWG8GnlQCO0QVbSFF6V3586X88vvCdQn3Dw0RiOgsqeJPBm_uloK21faf6j6j34TUBzJCc4sj9TZGGaZ-qGr") : ''}
                                    ${typeof window.translate === 'function' && pB.content ? `<button class="zero-trans-btn interactable" data-target="b" data-original="${escapeHtml(pB.content)}${__xT("ac-n9YnS1eljnfs3mH2df__YbfMG3kMvmNzWYNWJbuNc43NS-4kGBS4WcLJVu5h3JYGB0o8pLlURpO8CPp3AzdmOKGgL2eMoclV14GnOeFGfgG0PhBYLvX9kjERMBiWM-xBDlu6NC2zrUOa5M2mPSM1UPbBw4zlsvH86U-jWR4A-LcWJoTxt2ZsYcJh0V7smvVd6_35YAQayzL6eZGxNXhscTj7ziQA-NDBNnXNZl6Q0P7aBygBDL8BhU-lFmU8L72A_rAo2t2okhJ_hnF-PMSRqqKuB4ryG9Kc1gsQG0zCY6bbBTjfW0-JxvknfrF2OF3BOci67juir1PcB2vDD8RYJtrS4_KDYjPYngGKUG-ran3WavU6k6Bm7TvTcHKTa3ybxOozsYISEI9p5J8eNDsE-NtSCTWnOxfSS0jUsKubltETz7wOiRKBuI28vslwKYflFpnczaD50Gvf8qgqiqCIKDY_U7jflOW4sqUb1cG5dDhp99OFJbWZdsj8_QAk3jjbtnTqB2TT1DNfp5HGN9Ap56r_tMTv4Hj_Kp6A-oUnLrz")}` : ''}${__xT("FVa6s9xo-Tfgo-7P_RO21NHBFKKmn2yIw36UC-X_VMak3j9HBAn_wRp3OOhj8lWQuGLNDV8zAjHCuZwIW_ERaPWci0t-TleGvrvTNsaGpv07-6tk7ZifA6aUia0TpWQZ5bxPB36qm6I15r3TspFGRFmpH8VwnWITdOL_fKRxc2lnXoW6RBE-l_BO4YZRQqthNn7y2a35e-hmbkps8_hAbrhE_X3HZj-Itz8ql4z_29FNw6CkK3alVtULKhu81E9hsLw00-_i9lR6okYPbFVPTfT_Rr1RH5M0yR2I2HnvP1flblPE4kKRgDAKxyxWuV9Qzb7KDqJTOAZ24VQ45TX3LV9510xkHnPxT62XX959dptdD_BFnayHowYzo8YEm2UOBDgSfZ1mjZTHsZnOfjRdxtqm_Joj47tvWVV9T_R25gc7HhOZfo_rEXKj-KI3xDAB57QDoqhZwAiQX6yeWOntYxuwNu6TqSl15qHI4HVlGS16LMAyUh9Muw2pjARWpJ1OZkmQfDvpXwcdbKaUYPKy9QdKywu__7c2fBLcG7DtZyUuPMEezXnZlGtw52MYXIS1GODkuaA0Mb0Jf48pVV61ZfFIGR5-FPyV0YXUmkDDSW88-REt23OdmM_X-EjtKMx2fWygW33uKz91S8umxOPPm9SAAM00ks_aEQ5YP4B3-pKsqWdwUXFtvsn5BO33w2-oalKDIZcYF2BT0eEROQ53GjOnBUyWIqqLceBV_XTCV_7QMuZ8LkqDh6TmVvlcnsAuDP1tLjG44x0SzysawCIcvEMMucjloeKWMdERM9KM1xdrmePh7ZBONxcE67r-AelJ_CDXq41X6Fpl0TNWdqNjJ3aZ7nysfMHzN4bpdnDMetjjKYPIr9aoxffl6OqGszLGEMFftctpMna9rA_pm7G0KU9iCtAgTjSmIfjBvpMSDLOyczYhHRLh3nNxqFWOa5jDW8ygSRjKpJNyzY83BiIEinMZSrBkLSzqZNbceA_W2JcxBrXkhIEHBuDnA33v6wcNBfO4XTcABi0focfVeS1n1M4YuwHZztui1dbYlmvliHn2VSb9RW_iPv6wnps4X7MOMdFViQeDXSDOVzP0EftMomSRKWkc_DbDOIFs6oc8CCYMfvH20pZ-rsE8HmdE5XDfiaCGmUulObRg1e6RuRIuFUU_n94I_LP8tbSyII2oXIK3itkvXv-6wzmKnFjMLalKJ0rZki75fDgejfFfrOCFZXuS3s01AAqRGxLNzZ83xSMs8ku13I3BfA0FrBTpfi4NhkJnCA8VUO05QWO-e34lqrGzXaoH0MKBE0GcNXv1d60rXmnHeifQf7LPy0Cp1hM2QITedNyC9oX_Idy-UjodZQR__BMNQwRtjLkksyDiyo3l6u71149NOh6DLabRh2")}${pB.bound_regex_ids?.length ? 'var(--zero-accent-color, var(--SmartThemeQuoteColor))' : 'inherit'}${__xT("O8ai8HIT8QV2F2q2XfdZU5Ll6DAcvZJHUAmAbi1OcJRxPdo__LtFTKVrtQRuPoz-VxRoEK86RyhRFyGsCTASgetZHhZzz7ZtD9a9nZEM5c_e92N6exA0_Avuz-NlaLvtC0eMJwO6rxPBrnoIW8ApzpFnP4xeR3wWJXZrkufSLj8hC75SZZ36oLum4sJBDZw9axg2UxRqhhbTb-niEsVFM4C5wEuUnM5STnZn7qSgskQNBOV8jwkS9fR1N222o-thONyb0Kc2dkk4ETHC2L0YztVO9KgWymoeajlGZxCXsvZBnv5QSZ3nyGJG0XbSyFIoj3fNVNs0f92sk2MnRAIsiRN1_c-UpgmfwoBGmNYw_NZZTkMW9nCua6eetTZ3EJzpESRiBALMoCiKd6BP2ypjyuxkQIGSInpzVbKOqa1dPBDtzYM8DrMJwGNHnVhlLtyZHYBnvifCcUBuu3fCw4fN8KuoMFXj1ZyzJFlDzse0c-TdTOiNbW8lvSEV4asyWDvDnrOu_QQU79AjiHjGGqGuDYo1PcTqQVl8vksYgiYb92IcqDNqCu1fFFl8_KvYin6qge9jIgQWFFrH96M3Mz97TkvWPyL4kdusnLh0tRLwQ6Ij7X_h-e0KpdJ1aBjOMO1YOlNACBvEQH21wWsa5qmsY2wgNuaPLWsv0gn3NnRBpeeACZLTupsGS2uD2qEKRZoNyR91aImrradoBecI-3fDhMB1Kh1R3tHq84v0E4Bo0osROisjtJ_cV2sxk-aKr4d6SVBPuQZdKusOEdy7WC2KtBr02L8-xrHCV2jsxSL_TprXx57CVjPYXUVesm2pScSJ2qlgSDhawzTjoFOiqwQ8otsc1AKILywydGmXgvsvPEnv30caVJ1ji2VGbpOj5rn5nY-Xi2nXftjEhqwYy6V9eRZbnxKL5AAIx_hu4kn1qWtVOw11Iiy7Vwc3PzphBwzUekm2hrikqNn0Bg9yHT3HoKLIlpUpKNzkC5EZTACGbzYCDJJykhwO0amqjh4vxCIVWq5BSLV2WOUl96CH564iW0Ki6wgipqSI4f_5qcb5SlgZQJ5_YzG7G8rFqKsYbANYIYJVz49DCQYZxDWWVe4iUSt-i6gCBChmrw5MdEp9l38loTflvuzlbeibqsRHOPbkUQIjVUVjeqLiRiCo6bL5wV4rACTG__AKb_BUPqJ-nRZZKwJs74n45gVCpqVJw5CvvKiP7PCaUsw6Ip6WNtUZBhfuqbSutRafVaVyPtBWh9VTd5SusAkSXaHf4MiOxVg2LNvcIjhhNTE6kVJe5l80VozXEnQlcXK8rylbDeA5lnCqri_O_aywdIb3e6afaFHJtnjtLxrwuWPypVUtE7kkteLSHHOdBTtdPyfvbigeEqmpYq1dWaf4S6D5b7N8E8Ls_SydWVDRj6cnlz")}${escapeHtml(nameB)}" data-item="${nameStr}" data-identifier="${escapeHtml(pB.identifier || '')}${__xT("Ac5uq-PlDcR3FR6yyKirTNa_sFFhXQU3gDfxoyOr6fR-lbe8qlUvDObY49SZkjE_kF6XKpuPJ4n8zv2EtZyV-HBiLv53sYDPVfC7xoBAChw02svfcmd-2aDaHq3U5BsEhTiT-VQxvA7rehAN0OUIlNmLktseyQTEYmVtPuIDPXLCpcSuOICgokHjkVzDnW6NgurTUdx9LTBlDP-Fe9lrCIOcM5ttVRfMkr_iIoNrSNsW5mr0XTbeLFptq1sJJEwmX82-CmWqfVOuKIihc5T_tFUEaTKK1i0MpF_nAl-jjSjHtXNRnudD3QmH1R3xmy0KLi8m4gKtA-xmgYSUpd4uK3evG4ZRVS0kehN7QtW6XSHH2oQbG37VdXmDYznPjB_lKmQNyZ2c2krltCZHHi6OCSVTlO_2jiF454RfcwKyHFNupL8VVpWmH9wQnKvza-e-9lD8iAJodHkixbzpcstopx-yooTSGZzg9RmbvEBVEXzuSaORaxNFx1r48_DX5RWdfYpVDdTsnxZtE3cbtErc5QP_4zoV793XFiQr9NODZbxp1zA-1TcjXl7TmQk1PmPJLHZGgJh9W41MvgLF5xln5cEWrI0adY5ve0ZIFjnlP49UMiT3Ok8rWE44h0lFq1EcBy6T_tkeNsBaieA_BGav72YmREEdRqz42vzC2sB-QWqvRZQiqwyU0GeYxKYa0siymlwe6hgoL1PK_BujAQtKYtJw45KqiFs_WhcSArD1pyHis5PYg0WtUzoQP8zETn9towTj05bm8SB5vOPJiE8No0")}${escapeHtml(pB.content)}${__xT("GlrPPilVhUhOdBy5-xG0ph1gobkuAkSo0_pGkcY8naDawYAQO-EQKymGaQKRQ1L7ELfyet4npid-POGdWsYmLKCBTr9UMUxswaJjXzoTSKgJNrWdZlsGfZGMj_A5aPazAcqMNOBFAZYULYj5oI96gYRzeQ7FuoUALZubnAt9in72oJ0fXwS6ExPoTOOWwy7yzLu6Qh9_xTx1qZ-lA4aXFgS2iDuL2J3bv0iaT_fohlKdDQTvYZG_O67RO-YeowjyLRjT5tpAF-31tP5TZGBk9TN4GHUs4-2moLdH4gM9Alw-XkI2daVkdI7tr_qo3jPZ3gdCOxTEG_Wta5bv_7Xra7fATl4cTeM0gjqQi7gHdFwjRpG2AOYNRWv7ckPCxGTe3LHV210g_27OJD3rSK-3CSaE0_nbEnlwf7XnZkMvwXYBm7Zt-BkBL7rfEYeL-ad5LX2N_8b8zdtPFdzTHcyZGnJbWLCd3InjQH-lj42ggIXNBK2JOzuY_7AsEWqtYHXXuGu6mbqloi-cOynREcWHDlA02eYeTWqnBA-Iz1wfJ2InXK3u0IK6fhs9LOZauZz4j-46geoccB2P_KS5wmgFOdMNiztyWqroPK9M2A7z8cXaOSzkQroTEEjQkUiXJwqoPW7ID-pWcgiDLjbrCoyP7ckIDAju8DCoQ9hh87J7nlkfDJMCPZq6YJhkUYLiDHyw7VwQk0JE0zgS0b301MZjp4P6mYt1pNBXlyj54qNcO6iZSjKpVEtofFeMp-tW4e8qqKewkU3AIiB5IrRonFGX0OHhsLSBfNKjiiNWBcTYLNYceCrcCpC5yKr2cojQG2AaQzNXlHbns3ucpnhIgijQ7M9QmcZu70U7Y7a0wo0UezJ4xBd7EVyFktfm2W7zrtsz7GGq121i6TbIZHQC8vU424eqhMvFrE84W1ACoVG8Ru8GGaKfWjvwRWrlVCHX3tsKMgsVwj0MuJPRLfreWLsLpZk2BkxnwvNS-KaAVRcsLPDmlKp3yfWyEMX-bTJQIbBaXuOoVDUtRoa2JmK0iTb_QbO1jQ-r8ROqIT6JunzAJOISDro18ICKt_kXwOVoZ-Y2lmKId2tJDXlYl6b8tCymsp6thBZ8K1zoSdaLLcSBwwa4JKyw9crTC70nABEAqjRFikHMSTe36p94NoGuEzW9WU8bbD3tyZfdBdge23sZgHP0JO0yVUA5c9AvPW0KNtuwlTXRYFybKE4vnYLcwrQ4nj6Ve7TnPhTKlyZRBpDloa1-dmg5_5DhR7glfyYvwgS-E7pA65hMuNPRI-Rq30XDu_w4EB2l43qScSTwmjTPyd2niLWLpEp6Ail_FulpXSNs-m12sYIWeYn3RgP107gwyDR6PJVwFOEGVBBZrsOk1dOdgGUVxcL56_qsncuu5u9HsBt701e9AeoxTTsxYS5hVwJ2dsAx4SPGBUHrEAXWdIhNccd8iW4sV0QL5uqn0gU48BkUW9yli_lQtFODQ0_r4N5OYzomS9Zgd7BVgCfPFnNYnAnp1lCg_pOGnQ_5MQII5R2phc-kgFIC1MK5YHVXzns5yHc_myL-mu7uM9iM7kw823WQO7CJJlgyFFk1mc4rvx5puy_dshKUaH1ZDbPygnJwp0uVw5JYhQrVjZ1ae0X5AoLShxU7G5rHUYy5cOf_0Hj1J4aeLkDn5x-i")}${isMatched ? diff.right : escapeHtml(pB.content || __xT("NFxYfp-T"))}</div>
                        </div>`;
                }
                contentHtml += `</div>`;
            }
            if (!pA && !pB) {
                contentHtml = __xT("khMCGHTh53fR4eI_o7QYIPFUmkbd9mVLH9PPUGkHm03I1ksh1VofQ5IGHAl59ZPW6Y5ntgER3aNDon7w_CeQN-pyhSpLpAU2XrxXKG_8KJ1KURD_53HrOQn3gnx4HOQaIWd7907FUbzqfylLZE85iCnGkI9_Y4PPBzNOQMQOz37Att8Lg0VlMTi6dyOGWPKQjI7wM6ru6X3aawtoU_b");
            }
            $('#comp-content-area').html(contentHtml);
            const $bottomContainer = $('#comp-nav-bottom-container');
            if (contrastNavBottom) {
                $bottomContainer.html(`
                    <div style="padding: 12px; border-top: 1px solid var(--SmartThemeBorderColor); display: flex; gap: 10px; background: rgba(0,0,0,0.1); flex-shrink: 0;">
                        ${getNavButtonsHtml(navState.canPrev, navState.canNext)}
                    </div>
                `);
            }
            else {
                $bottomContainer.empty();
            }
        }
        catch (err) {
            console.error('[Zero] renderDetailContent failed:', err);
            $('#comp-content-area').html(`${__xT("DF11j_Rgt4Lt9cJzHfY18mTMOLVz5igqN2HInI-U6l1VdQNjeyszt5_tlEnrNENkgFdahf_YZokamJ1vADYFu0rNe2Ur-4twx3wNWBVnZA4Ju-kRfoweCB0HUuB1tjE_Lp3bEz")}${err.message}</div>`);
        }
    }
    renderDetailContent();
    $('#close-comparison').on('click', () => {
        stopDetailUpdates?.();
        $('#comparison-overlay').remove();
        if (needsMatch)
            performAutoMatch(true);
    });
    $('#comparison-overlay').on('keydown', '#toggle-comp-params', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.click();
        }
    }).on('click', '#toggle-comp-params', function () {
        const $container = $('#comp-params-container');
        const $chevron = $(this).find('.chevron');
        const isVisible = $container.is(':visible');
        this.setAttribute('aria-expanded', String(!isVisible));
        if (isVisible) {
            $container.hide();
            $chevron.css('transform', 'rotate(0deg)');
        }
        else {
            $container.show();
            $chevron.css('transform', 'rotate(90deg)');
        }
    });
    $(fieldA).on('change', function () {
        const val = $(this).val();
        currentIdA = val || null;
        if (!isPinnedA && !isPinnedB) {
            let linkedBId = null;
            if (currentIdA) {
                const manualLink = getLink(currentIdA);
                if (manualLink) {
                    linkedBId = manualLink;
                }
                else {
                    const pA = promptsA.find(p => p.identifier === currentIdA);
                    if (pA) {
                        const pB = promptsB.find(p => (p.name || p.identifier) === (pA.name || pA.identifier));
                        if (pB && !getLink(currentIdA))
                            linkedBId = pB.identifier;
                    }
                }
                if (linkedBId)
                    currentIdB = linkedBId;
            }
        }
        renderDetailContent();
    });
    $(fieldB).on('change', function () {
        const val = $(this).val();
        currentIdB = val || null;
        if (!isPinnedA && !isPinnedB) {
            let linkedAId = null;
            if (currentIdB) {
                const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
                const key = `${nameA}::${nameB}`;
                const pairLinks = links[key] || {};
                for (const [aId, bId] of Object.entries(pairLinks)) {
                    if (bId === currentIdB) {
                        linkedAId = aId;
                        break;
                    }
                }
                if (!linkedAId) {
                    const pB = promptsB.find(p => p.identifier === currentIdB);
                    if (pB) {
                        const pA = promptsA.find(p => (p.name || p.identifier) === (pB.name || pB.identifier));
                        if (pA)
                            linkedAId = pA.identifier;
                    }
                }
                if (linkedAId)
                    currentIdA = linkedAId;
            }
        }
        renderDetailContent();
    });
    $('#comp-link-btn').on('click', function () {
        if (!currentIdA || !currentIdB) {
            toastr.info(__xT("1NL263no8E61kDxsf-rMjlBLalbusEu5"));
            return;
        }
        const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
        const key = `${nameA}::${nameB}`;
        if (isLinked(currentIdA, currentIdB)) {
            if (links[key] && links[key][currentIdA] === currentIdB) {
                delete links[key][currentIdA];
                if (Object.keys(links[key]).length === 0)
                    delete links[key];
                localStorage.setItem('zero_manual_links', JSON.stringify(links));
                needsMatch = true;
            }
        }
        else {
            if (!links[key])
                links[key] = {};
            links[key][currentIdA] = currentIdB;
            localStorage.setItem('zero_manual_links', JSON.stringify(links));
            needsMatch = true;
        }
        renderDetailContent();
    });
    $('#comparison-overlay').on('click', '.zero-copy-btn', function () {
        const text = $(this).data('text');
        navigator.clipboard.writeText(text).then(() => {
            const $btn = $(this);
            const oldHtml = $btn.html();
            $btn.html('<i class="fa-solid fa-check"></i>').css('color', '#8aff8a');
            setTimeout(() => $btn.html(oldHtml).css('color', 'inherit'), 1000);
        });
    });
    $('#comparison-overlay').on('click', '.zero-trans-btn', async function () {
        const $btn = $(this);
        if ($btn.hasClass('processing'))
            return;
        const target = $btn.data('target');
        const originalText = $btn.data('original');
        const $textField = $(`#comp-text-${target}`);
        if ($btn.hasClass('showing-trans')) {
            renderDetailContent();
            return;
        }
        $btn.addClass('processing');
        const $icon = $btn.find('i');
        const oldClass = $icon.attr('class');
        $icon.attr('class', 'fa-solid fa-spinner fa-spin');
        try {
            const result = await zeroTranslate(originalText);
            if (result) {
                $textField.text(result);
                $btn.addClass('showing-trans');
                $btn.attr('title', __xT("sbg6PckNrv3"));
                $btn.css('opacity', '1');
                $btn.css('color', 'var(--SmartThemeQuoteColor)');
            }
        }
        catch (e) {
            console.error('[Zero] Translation failed:', e);
            toastr.error(__xT("npurgRHZAAh"));
        }
        finally {
            $icon.attr('class', oldClass);
            $btn.removeClass('processing');
        }
    });
    $('#comparison-overlay').on('click', '.zero-edit-btn', async function () {
        const presetName = $(this).attr('data-preset') || $(this).data('preset');
        const itemName = $(this).attr('data-item') || $(this).data('item');
        const identifier = $(this).attr('data-identifier') || $(this).data('identifier');
        openQuickEditor(presetName, itemName, identifier);
    });
    $('#comparison-overlay').on('click', '.zero-inject-var-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const targetPreset = isA ? nameA : nameB;
        const { showInjectVariableModal } = await import("./utils.js?v=1.1.22");
        await showInjectVariableModal(prompt, targetPreset);
    });
    $('#comparison-overlay').on('click', '.zero-bind-regex-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const targetPreset = isA ? nameA : nameB;
        const { showBindRegexModal } = await import("./utils.js?v=1.1.22");
        await showBindRegexModal(prompt, targetPreset, () => {
            needsMatch = true;
            renderDetailContent();
        });
    });
    $('#comparison-overlay').on('click', '.zero-fav-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const originPreset = isA ? nameA : nameB;
        const { showCollectModal } = await import("./utils.js?v=1.1.22");
        await showCollectModal(prompt, originPreset);
    });
    $('#comparison-overlay').on('click', '.zero-overwrite-btn', async function () {
        const direction = $(this).data('direction');
        const isBToA = direction === 'b-to-a';
        const srcPreset = isBToA ? nameB : nameA;
        const tgtPreset = isBToA ? nameA : nameB;
        const srcId = isBToA ? currentIdB : currentIdA;
        const tgtId = isBToA ? currentIdA : currentIdB;
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const srcPresetObj = pm.getCompletionPresetByName(srcPreset);
        const tgtPresetObj = pm.getCompletionPresetByName(tgtPreset);
        if (!srcPresetObj || !tgtPresetObj)
            return;
        const srcPrompt = srcPresetObj.prompts.find(p => p.identifier === srcId);
        const tgtPrompt = tgtPresetObj.prompts.find(p => p.identifier === tgtId);
        if (!srcPrompt || !tgtPrompt) {
            toastr.error(__xT("1OJK8kaMTfp8auc9k_bNF9Y9inj"));
            return;
        }
        HistoryManager.record();
        tgtPrompt.content = srcPrompt.content;
        tgtPrompt.name = srcPrompt.name;
        tgtPrompt.role = srcPrompt.role;
        tgtPrompt.injection_position = srcPrompt.injection_position;
        tgtPrompt.injection_depth = srcPrompt.injection_depth;
        tgtPrompt.injection_order = srcPrompt.injection_order;
        tgtPrompt.forbid_overrides = srcPrompt.forbid_overrides;
        tgtPrompt.bound_regex_ids = Array.isArray(srcPrompt.bound_regex_ids) ? [...srcPrompt.bound_regex_ids] : [];
        try {
            const { UiStateManager } = await import("../qr-snapshot/state.js?v=1.1.22");
            const autoMigrate = UiStateManager.get().autoMigrateBoundRegex !== false;
            if (autoMigrate && Array.isArray(srcPrompt.bound_regex_ids) && srcPrompt.bound_regex_ids.length > 0) {
                const { migrateBoundRegexes } = await import("./utils.js?v=1.1.22");
                const migratedCount = migrateBoundRegexes(srcPresetObj, tgtPresetObj, srcPrompt.bound_regex_ids);
                if (migratedCount > 0) {
                    console.log(`[Zero] Auto-migrated ${migratedCount} bound regexes to ${tgtPreset}`);
                }
            }
            const srcGroups = GroupManager.get(srcPreset);
            const srcGroup = srcGroups.find(g => g.ids.includes(srcId));
            if (srcGroup) {
                const tgtGroups = GroupManager.get(tgtPreset);
                let tgtGroup = tgtGroups.find(g => g.name === srcGroup.name);
                if (!tgtGroup) {
                    tgtGroup = GroupManager.create(tgtPreset, srcGroup.name);
                }
                if (tgtGroup)
                    GroupManager.assign(tgtPreset, tgtGroup.id, [tgtId]);
            }
            else {
                GroupManager.unassign(tgtPreset, tgtId);
            }
            const isActive = pm.getSelectedPresetName() === tgtPreset;
            await savePresetWithoutRegexToast(pm, tgtPreset, tgtPresetObj, { skipUpdate: !isActive });
            needsMatch = true;
            await syncBoundRegexOnPromptToggle(null, tgtPreset);
            const localTgtPrompts = isBToA ? promptsA : promptsB;
            const p = localTgtPrompts.find(x => x.identifier === tgtId);
            if (p) {
                p.content = srcPrompt.content;
                p.name = srcPrompt.name;
                p.role = srcPrompt.role;
                p.injection_position = srcPrompt.injection_position;
                p.injection_depth = srcPrompt.injection_depth;
                p.injection_order = srcPrompt.injection_order;
                p.forbid_overrides = srcPrompt.forbid_overrides;
                p.bound_regex_ids = Array.isArray(srcPrompt.bound_regex_ids) ? [...srcPrompt.bound_regex_ids] : [];
                refreshChoices();
            }
            renderDetailContent();
        }
        catch (e) {
            console.error('[Zero] Overwrite failed:', e);
            toastr.error(__xT("uNAS_RHZAAh"));
        }
    });
    $('#comparison-overlay').on('click', '.prev-comp-btn', function () {
        const navState = getNavigationState();
        navState.prevFn();
    });
    $('#comparison-overlay').on('click', '.next-comp-btn', function () {
        const navState = getNavigationState();
        navState.nextFn();
    });
    $('#comparison-overlay').on('click', '#comp-pin-a', function () {
        isPinnedA = !isPinnedA;
        if (isPinnedA)
            isPinnedB = false;
        renderDetailContent();
    });
    $('#comparison-overlay').on('click', '#comp-pin-b', function () {
        isPinnedB = !isPinnedB;
        if (isPinnedB)
            isPinnedA = false;
        renderDetailContent();
    });
}
export function pruneManualLinks(currentPresets) {
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    let changed = false;
    for (const key of Object.keys(links)) {
        const [pA, pB] = key.split('::');
        if (!currentPresets.includes(pA) || !currentPresets.includes(pB)) {
            delete links[key];
            changed = true;
        }
    }
    if (changed)
        localStorage.setItem('zero_manual_links', JSON.stringify(links));
}
export async function showContrastSummaryModal(nameA, nameB) {
    if (!nameA)
        nameA = $('#contrast-preset-a').val();
    if (!nameB)
        nameB = $('#contrast-preset-b').val();
    if (!nameA || !nameB) {
        toastr.warning(__xT("4Zh4bELi8LgoUZyPnlrLQmqomAr3PlkPo1k5ZK"));
        return;
    }
    if (nameA === nameB) {
        toastr.warning(__xT("4Zpx3RYRkneX3rOGFAFnnpO35VrDbDRedGbGgz"));
        return;
    }
    const promptsA = await getPresetPrompts(nameA);
    const promptsB = await getPresetPrompts(nameB);
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    const keyPair = `${nameA}::${nameB}`;
    const pairLinks = links[keyPair] || {};
    const displayed = document.querySelector('.zero-pc #zero-tab-contrast')?.summaryItems?.(nameA, nameB);
    const usedB = new Set();
    const byIdentifier = new Map(promptsB.map(p => [p.identifier, p]));
    const mapBByName = new Map();
    promptsB.forEach(p => {
        const key = (p.name || p.identifier).trim();
        if (!mapBByName.has(key))
            mapBByName.set(key, p);
    });
    const matchedList = [];
    const onlyAList = [];
    if (displayed) {
        for (const x of displayed) {
            if (x.b)
                usedB.add(x.b.identifier);
            if (x.a && x.b)
                matchedList.push({ a: x.a, b: x.b });
            else if (x.a)
                onlyAList.push(x.a);
        }
    }
    else
        promptsA.forEach(pA => {
            const idA = pA.identifier;
            let pB = null;
            if (pairLinks[idA]) {
                const idB = pairLinks[idA];
                pB = byIdentifier.get(idB);
            }
            if (!pB && !usedB.has(idA))
                pB = byIdentifier.get(idA);
            if (!pB) {
                const key = (pA.name || pA.identifier).trim();
                if (mapBByName.has(key)) {
                    pB = mapBByName.get(key);
                }
            }
            if (pB) {
                usedB.add(pB.identifier);
                mapBByName.delete((pB.name || pB.identifier).trim());
                matchedList.push({ a: pA, b: pB });
            }
            else {
                onlyAList.push(pA);
            }
        });
    const onlyBList = promptsB.filter(p => !usedB.has(p.identifier));
    const modifiedList = [];
    const unchangedList = [];
    prepareDiff(matchedList.map(x => Object.assign(x, { idA: x.a.identifier, idB: x.b.identifier })), nameA, nameB, hasPromptDifference);
    matchedList.forEach(({ a, b, left, right, kind, changes }) => {
        const hasChange = kind !== 'same';
        if (hasChange) {
            const diffs = [];
            if (changes.includes(__xT("Eaw_U8gaIqz")))
                diffs.push({ type: 'enabled', desc: __xT("eh1Owmo2w80AobpB") });
            if (changes.includes(__xT("k_GT_ep5Jfj")))
                diffs.push({ type: 'binding', desc: __xT("ZNNGy7NVLIWAobpB") });
            if (left !== right)
                diffs.push({ type: 'group', desc: __xT("yQs_jplT") + escapeHtml(left) + __xT("3FDGMklT") + escapeHtml(right) });
            if (a.name !== b.name)
                diffs.push({ type: 'rename', desc: __xT("72IZo_lT") + escapeHtml(a.name || a.identifier) + __xT("3FDGMklT") + escapeHtml(b.name || b.identifier) });
            if ((a.content || '') !== (b.content || '')) {
                const linesA = (a.content || '').split('\n').length;
                const linesB = (b.content || '').split('\n').length;
                const charA = (a.content || '').length;
                const charB = (b.content || '').length;
                diffs.push({ type: 'content', desc: `${__xT("2xNAqs9AwY7PtXM19SbsXT9oqNwPTumx")}${linesA}${__xT("XHj")}${linesB}${__xT("OBeXb4074225hKronZ2")}${charA}${__xT("XHj")}${charB})` });
            }
            if ((a.role || 'system') !== (b.role || 'system')) {
                diffs.push({ type: 'role', desc: `${__xT("ZwfY3fEQ3UY1N4A8")}${a.role || 'system'}${__xT("3FDkUSlT")}${b.role || 'system'})` });
            }
            if ((a.injection_position ?? 0) !== (b.injection_position ?? 0)) {
                const posA = a.injection_position === 1 ? __xT("6AqU9K") : __xT("83vU9K");
                const posB = b.injection_position === 1 ? __xT("6AqU9K") : __xT("83vU9K");
                diffs.push({ type: 'position', desc: `${__xT("9_XaY4EQ3UY1N4A8")}${posA}${__xT("3FDkUSlT")}${posB})` });
            }
            if ((a.injection_depth ?? 4) !== (b.injection_depth ?? 4)) {
                diffs.push({ type: 'depth', desc: `${__xT("3lCmefEQ3UY1N4A8")}${a.injection_depth ?? 4}${__xT("3FDkUSlT")}${b.injection_depth ?? 4})` });
            }
            if ((a.injection_order ?? 100) !== (b.injection_order ?? 100)) {
                diffs.push({ type: 'order', desc: `${__xT("FB8NefEQ3UY1N4A8")}${a.injection_order ?? 100}${__xT("3FDkUSlT")}${b.injection_order ?? 100})` });
            }
            if ((a.forbid_overrides ?? false) !== (b.forbid_overrides ?? false)) {
                diffs.push({ type: 'forbid', desc: `${__xT("jNf95ZQDZmY1N4A8")}${a.forbid_overrides ? __xT("mfc") : __xT("HCA")}${__xT("3FDkUSlT")}${b.forbid_overrides ? __xT("mfc") : __xT("HCA")})` });
            }
            modifiedList.push({ a, b, diffs });
        }
        else {
            unchangedList.push({ a, b });
        }
    });
    const modalId = 'zero-contrast-summary-modal';
    $(`#${modalId}`).remove();
    const timestamp = new Date().toLocaleString();
    let mdReport = __xT("YibbsK4TKwqjIp3alui0y6uabE4GNBr5L1-ZM-luz591BwnW14iJzSfjWxmOf5bkWQgnk4hqWsx1-5ISrLCn6TX370gzaxLl");
    mdReport += `${__xT("XNVoWL4NUvkSzs8S__Bk6AS_GZXYwDjheZCx_ms2")}${nameA}${__xT("VoV_G7H3kZz")}${promptsA.length}${__xT("VoWASlZkn1z")}`;
    mdReport += `${__xT("d3JkammyScqFR7Yo2FYgLJGGbDniLJPhE9_0DFzWsrK")}${nameB}${__xT("VoV_G7H3kZz")}${promptsB.length}${__xT("VoWASlZkn1z")}`;
    mdReport += `${__xT("qsojiAu_IUHC9Emc8G-yhOgqZ0HPTumx")}${timestamp}\n\n`;
    mdReport += __xT("2baNaZFIOdoLgQTXVVuiGNiIy3krjz");
    mdReport += `${__xT("XNVoW5u8rT9_D3hH0Pu_UM1IJC8rh9jheZCx_ms2")}${onlyBList.length}${__xT("3FxBOlmT")}`;
    mdReport += `${__xT("7iPY-I8ERl1WgBX7jE_MzQw7_OW26yvgEtI7TbreVc-QZQAz")}${onlyAList.length}${__xT("3FxBOlmT")}`;
    mdReport += `${__xT("7iPY-I8E7ThWgBX7jE_qIbUg_O9ocY8vEtI7TbreVc-QZQAz")}${modifiedList.length}${__xT("3FxBOlmT")}`;
    mdReport += `${__xT("d3JkaamATrft90UvyEba4RypdUM0FazoE9_0DFzWsrK")}${unchangedList.length}${__xT("VoWAS_Kkn1z")}`;
    if (onlyBList.length > 0) {
        mdReport += `${__xT("fUoJiA5_jeUTX4s5Metj6ScddaS6TuMx")}${onlyBList.length})\n`;
        onlyBList.forEach((p, idx) => {
            mdReport += `${idx + 1}. **${p.name || p.identifier}${__xT("8-GN_bbsiFvsr353nrirO6Wi")}${p.role || 'system'}${__xT("yBePbUdfkt25hKronZ2")}${p.content?.length || 0})\n`;
        });
        mdReport += `\n`;
    }
    if (onlyAList.length > 0) {
        mdReport += `${__xT("fUoJiA5_jePOXVs5I7QthkcddaS6TuMx")}${onlyAList.length})\n`;
        onlyAList.forEach((p, idx) => {
            mdReport += `${idx + 1}. **${p.name || p.identifier}${__xT("8-GN_bbsiFvsr353nrirO6Wi")}${p.role || 'system'}\`)\n`;
        });
        mdReport += `\n`;
    }
    if (modifiedList.length > 0) {
        mdReport += `${__xT("fUoJiA5_jeUyX4s5jQxLjpcddaS6TuMx")}${modifiedList.length})\n`;
        modifiedList.forEach((item, idx) => {
            const name = item.b.name || item.b.identifier || item.a.name || item.a.identifier;
            mdReport += `### ${idx + 1}. ${name}\n`;
            item.diffs.forEach(d => {
                mdReport += `- ${d.desc}\n`;
            });
        });
        mdReport += `\n`;
    }
    if (unchangedList.length > 0) {
        mdReport += `${__xT("fUoJiA5_dZSSRwlfk2vskkcddaS6TuMx")}${unchangedList.length})\n`;
        mdReport += unchangedList.map(item => `\`${item.a.name || item.a.identifier}\``).join(', ') + `\n\n`;
    }
    const modalHtml = `
        <div id="${modalId}${__xT("QIVM3SKpYkCy0e9meL9qo1JIDJ8cjapUfnVmrdw8cFo9J4i5Ob3WtU4-T7Wr0HlVk9aWc5bNqDBKm6emmp5hST5oio_6tpkvAh77HRiT9v4ztRKRR-01vHorkp1R_Fj_OyU-WDw1HPz1xkd0QZxMKgnz0-z9o8QlJBhDeDZp8qeulcJaY7eEqN5nyrCkBaPqbfU7wp6OoHIMXusIZlUZ8jL-xJ7zt4ykXndPTq9t1CQKwWaOYXeSGADASpuDovJ-nx25le8DH7Nyftbz6SY_aJIFkIvFrC7X_l57gbzyRXMI-roh5GoDBB1RS2nkrLT3S6qo-kSzJQ22drq9wLcS9a1sOUsaVOhOP_TNY-xgsT_s6pYHFRBoBjdRDOqfICf0YNIs1JAx4FaLAyOZX3G2b7PVN7l0nz_YMnQ3BpcH9BOeDjvxZebvwftkhM7xWVTeS7BdXfNOBPlGbF9xazGpf9-G6JfWqhPooWvoHJubBIQ1dsVFo781J6MlGIsyJmKxChTLTKmmfpZTOQ4mSiZ3rK8Pq0Z_WRL8c6s0F73F3yOavIbhTKEWjCNH3wwWpha6K2EhzPa_BBK3fcEuBucsuHgMQ4NifrWrNk3ThCDCzMM1MZO1BevGkR78JO5MIxejCQhZIwJJbucruPr7iYDJddxKcewIFxIaviJ7H7bMc2ImbUFxk2VS8kebtTdrwlae6yhwY-Godfobu_sKbNulsOU1nrUEXGbf_90dB83Ywr3ZwM_Gu664tMdbJbiblJx5twPygq3-xpBG304uhcQ_MeFsCD7AoSWZouoqi_XrIZsNlwfFQrBdekr7_Bf6kRMrXhtStl3bKlQA0ZleXnpoyWn23Eu-lW33eCm-1-io9sRTWCCCJaS5jXqBm0WhcCqE7hAuzI63o5tGnPRPrcv__UpMwdwKw0JOALkYBBJUYsfhvFuxJ2pNbgSTDj1wHSMiz4QFfKen_q_Eue1vLAKf-tFoA-B8krcnsD21uubHBsQwKWpBWGNfaM2z0p0YIkCqdazVi4LtnYmmP_ACsvz6TPGLBdsg_TMBco8fdq7EPnRFQyvlUSyl4M7JMNGut9TDfmkR1lMFy9WQc6bongW__SzIbu7dsSNu7dYjKzcocm-TNU00ZM6PgGI0fhmKRFq9EnD1QZtZHKUIpneEEHMdswKnQ7byeEcBIFn7n7L3KoMQYVducIQp3-j840e0TJ7qh-B7-soewLkUSBxU8CDr0WxWqsu2AxGOvzV9uWCWb1aNTrh70ww4FDQJ6GgvjgUCzxFgF4SibKKSr7nG9IVkyO1vC_OcHfiKV0rAUREnTsW0pLICt7kiJE2DCBJg0yB1R-beB8sS1HsDCf6pi0Nr6HEe9rLzDUPFVI7fC5XHv8O5Xd4h0cOArkd_OeHiN3xo2ZGFwOiFa7yRRMN_NESF4dcA--M90VtfEXGzh3-rw6NYgnk7GgPc0Z7K42Fu8Cpuo1rDgUauZqDoW5kmIgfnnBMUCxuTevpeVFkl_YBVgr5JLlAaoHss4hkREwoJqa1IVAH_hPNGcPkEErAZ_orjauYikyCFX21Oovv169ynHhyM2h4xSOYgrR4y2NN8svxJq_KOs-naq1aFeCGajfc-K04tmH_9mevHtyozFWdKEcMLiLaWgJ1DaawLY49Q8HY4wGHCMKepkZpOFEWWoHEnLkarbuNeKeQiVnD9m1WRtHJGTbI8XR6N-Fnv9xzIj495gXU45LVvdGhPCIHdtMbNKkeEz7wP1f9G9yYyxzNAU5WWBFtAJ-HKxN_AcIpxgJhx4UmieMkWcAXw1V9MDI7uBQJd2z79AqkrSWldyUey-lPUssTjOb-3K9qFiJ1P0UJ6gEBW8a8jBFSuroP8gVQAtWfb5l4ng5ebfbal5poxQN0dVDYP9LNfxG5KiOhSpyUQ_YyNfJd9hPHy4xTNoBhG1pkHGikXySWxn1VVZToknzcpXUPcUxFiXT9SL2mJk18o9T45zS-1_sl03bEDzeaHsvYLPyptJRTB1YyCHxIkDsIA1VRRMgxqYrJJH9HEpNw2D-6fEZiMm0aNKSQy_LObxI5vFHH00XB078caWlgWeP9HBLR6mXBFwKXj95RZqLF3ZlmjNkLJYgauV7rAtJAiWsWdC0oAFLTcNEFBSU3kJM77gcXFWbs71LtHuinbT7OYEE-1n_SKux1AQtVB-CmIaa_EWJm43bwPchn1dXwGYQlefCfeSvp4G-Jid4NHvl3SNOfW3Bg39EQbJEE0H3j65JSdPcpuHjOS2Xrfcwc5g8y19Hj45naMW1gSeeqWBE_q0pko3ZzpMbLDwQaA1QPZCX3JHmcFH1XHft-PBKa7uo9RmfGq2EpPColBtsOjUR2uZfUMhDBi9wHsP7HxIiEM9XkoFECJ4X2ZRU6L0dmP6gpv60IsMA7ajN58d25ax_OnplyTHFNsMmcl5XH_fHyRy3gXCdw_wR2O9Oarq3lquy6GRlEOOfwt74IrZJXb4xnyFCu4n57vgS3ZuA__3YHQn1bYFzEpWJngY3Ra8CRs0VQmjxbLqTksTyh1L2pxA2q-T-pNjemhYMW8y-CTIhnPO2nnfVtBxu6gXfFhWrYOKv4960xA4gMqKTw8ZlDRoNcJHMCpDbcBen-GKqFlOryxtjLZMSbG5Ub2jDoNoCz6EA2S_ZBDeBVTVYAE3ySQdsY_42u0kcH8qoHExnPPhpDL3YSjtZEPGPD0wrDe_3Co_OEpESdQq2RJqrCwo4eGmQiNGSqnPSl4UDi1dRSxHxG9IR_NV_6ODQZRtBpZU-W2Ga4Y_ckU903N5iGiI_tdCzTcieLVrgQ5ionsX_gUUbB5VTUWek_KcCWerFOCPHD1nCOlCJYfWV-xUIquyD-0nxUN9lWU_98xbzTYPsWlUeTDx5keq3qxLCy2YISe4MvU_YPp2A4kQGwvsh50SxLChBtSyYYtsDmmpJjiT4zeZ7P_YU8iJVZMqirDdHkgvCm6ebpeOxWAs0nnHA8j5rKsYd_S0L-eYoJMoXC3LJFZZs68OxhmRUzYO4qjoD37OOzJZjEVa2wjUpB7am5WdFZ7lUBLuGtdZnSfs8yz3BQ6vee-B_VvbndneoizARf8GFG6ekRttL7YH5OGw9ORyadEHX2_a9o6zszrgJcfoLxuq9QLgrsZ2FFJFqk9ODqEm2jThc-AP5YjpdrSgJtYzLdEDJMA-jykKcaoScvAXGzmMQeG66wQ4B7MoXbnk8yfptECHOFhEzXPWkUywcdbb_o29JE-05IOcfeYi_hUdiNYtpzUpljf_xrMYZS_uInYCQIQZOtxAg0uQoEMMhYp0BxLpr50UpoHLfFahs3VTca9n6cC9yIocwZQy0WKuNaTIpGlesL2e0KtlGrfQQ7oUOWyeMbtdsooF0HupEvMS69lm4ZxEMB4Lf8aMHY_ZW3qUnocNW45DkvdZq0_uKC6wzr_9U60cu84D_J4SetyoTZ3vmmHss4EHTIg0-HnReW2FrBGZmBPrHK57yjkqaeUfTKMREostmn-DwFBpFQjU6-mUfxuGiNDAo7opNZQqPDALUpE1So131cmr9vVm5I9Kxc")}${escapeHtml(nameA)}${__xT("3FDkUSlT")}${escapeHtml(nameB)}${__xT("0FR0dqtGcuSYtT3LeZrLgmjzcDnBJK4nqUNjKj0S06LEVztZjLEMJ3P1_amcudDFLGr15jA-he9ZyVkwastPsD0GNAr2P5RfoFXP7Q15HhIZzbLWwEVHhkQP8UR-zpdwgrLel5w9eNzhQ5_VgxIXjh9GkJ1pi3w71PptOayxNPAsgPneTB9wkDqPVN-DfP2Si33QSaXWUvtOvqbbHQGm9nhajoLnCzaDOvTKbP4P5jCiPVJjLH8_gfKL5T569h6qqNdUrtHGMnpmg01_jiPxnKd5sKE8aghLsWG8d9e6561FuuaA9y4j8TizviKFgYvSKsRcA0Fk1MUlNHXZYdFI04DuMSbucHvL6QsLNhjXsncCqot-ysw7x6hmIXMR4FAmeOocq2o5o44Swh0HVDYBNmvUYLmZ408jD1tzZKWbHFMBdzXaXC-pKBpTSxwYle0OgySkblV96-HPrr_iuu-T29QyzVyD5aM_w0JBufWOW0KWSyMSAg2z6T9B9AEVgJOdVTgkRXEEKMr-M04Ku0XWduodBg1G9BwL6_6l19zQRggovqa9CYx0tP46hsw26jKAU2Pfo7-HiOvZ8Yp-UdRgoxSit9a__9dqBsAuNOZI21YTEqYkO2qM9xNTGNH51NpITaUf15ptGjlN4CIvQ4pekO4uOCIh3uooijm9IlrkiiI7J4bvadMPC9Is5V2WtkvPfCv2Ob2Date8CXuZYYACSfcn9GTNC4dI_QpvFgrkpNSbnIr6hBjSpzV1cEp-S7beePOjhNtkiKn-3JuAjLDM0ja8X6tFhUBtkVwWKvv1C4Am8uvfONpOie7hCfhZ6O7gHKbLqJrBbG_xKcjQ0dW1rZ-WL6O3AiuMk8qSXHgf4h7Hc_Nv9faRFUsPMwO_3VrtH-ZCqHYyqIJp0wWzxPzGkIPfPsdSDKDJ29nHGcITT8xEB17oweugJSNpoP45I6qja61aNPcLUo51PPpaSsjBR0f-hpH9rQU4LmGR2eHcD0Wii1xL0wDl2bOteqhEOTBLGDIOF5i2VwfB4GeoMPJMXqkbRGW-ADoWwlExcYYaXbJHH0OPVY4wvRvaKUpIzcsIWOVKhSurJQFHpc7ovSEWi4eOWltOEOe0imZVMxSAE1NRPw92ZI2KRnoj2tK2KuKcsI5ukiiGuh48EjwRW0oYRiFOku5pKVv_tCiq4tE6YxuPQ1UHF4BAEQNYHKdfFp-hlcKESxnn6BHXjzOpTYL7NQT4s3zf8bJSzZ59gYd2hOgIfQJ5Jc7UdvdEQDdSbOAIaTyWHZsxn-xps2kTP3WmMuKCC8L9hn3f83x1dht6y25fGp53tJ-pvUvsR60paRRZbD8mrrhnrMzdmu2TZNkyZ6A7ZkKW8lozNDPtrLveMNiCaMcFDbpEX2bfMEqP1DaqfVBGUgY9J4l1r4q9cd8o3CGlbg8OBAOyD2NgCmHP9lcWBL7C6kmex7aJZrZsn3ha_R5TZJubcPOpHYeqW0YplDiZ8kNQA7BYSfq9Rm6HXmZCJvxd3rmn3cnO7PqaZ0KsxHVoXRgffBVAGNd5gminqvyLl7wxDgXfP87YjU1dYQrABVYPkcijEypHx0VnFN1T7zaYAQu2j2sfRGvfjHYkadUFyGEqdBT4LBuIarYdJplWG0q9PooLsrUAb9malpZdtuzm90d0BzqpEXqLNndo0DbJfftktuKoWR2yiBeSAMLy7lefKJjPGgV5rmlWTrJYin39fxeLiPb-K42zcfC1Zc9ac8abuDoNSWcGxg-sPKwJzf0vzykYnh9SzqnUOkk9nwUTFdx6KBLQrypKNTQ73CKjTHY5x597pTNpXsneb240qo2hhoI5iFr5giuYrCzf9FZJDYLvcXzILqcS4ucFFxsM8K_EqPY-ZadyN-iROnknCw8XEe1g1zFxvXt6OoZd4YfPeUKqEUt6efc4Pe69BrmciBwAWz0MyZregky45RNtmOzNDuC8dH_tF-wPaxck0xYy1PvJjIZSVD_RbLy9YFXExgurkte6NqooZTepjM-VdX2g9HzjYFuXuLUxUXpKU4Pnt6KY-1r-B6Am")}${onlyBList.length})</div>
                        <div style="font-size: 18px; font-weight: bold; color: var(--zero-success-color, #4caf50);">${onlyBList.length}${__xT("PpJYq78HW35BzTR5ihH0tAeuTkRCxx0PjKItC5qkaP8zQ8CZmX4jNkKFT__uCl4NGHbBcGEhhN8IaPF2GDHSB2RexOI3sd2UoZKZ8dq3JaRZUbbuHIP-1oqCDYjCDRTKC3Tg1lAXv-_YDib_B1By8g7XN0wjAONEYjWO_aSRR1sYjBUtxaN3UVa9Aj7CYRDg7Rm9UTLEKoMbN_1pHJkTzn9eMUvDWMzwgMSIExePxLXi0PxsFC_LixrLZvNch7oxwa3JiO0bfq5i00tO12iG8VVQhXaYKNh4bumhHu0DH7vusFFLE96vlh7bEGmcftJEYJWXjJt3Sc-tZsNBTtqpRDU6_YCDc7hmKUXYTm9RTVbEy1QemIZQKMvDRjy68q9E2ji1iGnf22XLTwHqApAO7ls-ryMV_AXmQcR8Cuy-PE4HSlM89LdPn4F0fvXOw3aWa3w2bWKjQZkjk4YU5TlFHin9xOlRqr-ZC3KigHMogDQczyCmbCmkq5GLquo7aPqmn28IOEL-1eUzFJYBq2EAiHJd2ybg_i_5QmLM3f5OCg_Rp1OcLBzYfnWywbHZAerOb5zeZ6hsPwAuBAd-zZriXbjker7G2Zq6tj3uLn5GX2vVnWDCyLSdkDqbBfYE1ugzD18oLkj6HiVa5MyoDZEnpUw5DCzJ05vs-oiYGrI11SQ53ekWorvDGnNjNZSW8HvfdVEMGzwtU_KBcb21J2wK52")}${onlyAList.length})</div>
                        <div style="font-size: 18px; font-weight: bold; color: var(--zero-danger-color, #f44336);">${onlyAList.length}${__xT("ujURneOYjOgf7SQzGcuOQ00b2edExl3aLsC0cKJEcNwIZiAfjwXKaGtCyFfTyhytfcgSn17aU5OB2ZNcSC9KlSS3dTy_6PgXxL9Mrw7YQjcXgh_6aoBog4KDrrv2WXP1N3hWYNEwXsKnd9IIyM7mQtzniUU159BuW-CCnqmiUkvOntyezgqkGsWk173U4GMU5RgNmdn5wlsaChidPxQr_xwf3ya1viOFwti13IpgCoSeJuU8lGuLvrncikLJxfYSoM4nXicYM2ENx-OiPGElL2cnXFrptVKdUNiu24PwT8MLZO2IJyJ3V3JZ2I2RXc1nns6eRaGYxiKEjpY0a0C3IuleW78ka_vzNzMJHoKi2kCcdVIq1mf0eepGNXeq0I7tEXIj2mBQVCJ-p2cTJ6Ul8MlrV6K0h2u7fj0ni7uIfhBiu3BGARTcNGRmt1Ye1eP4Dbm8jJwnGNqxdPQTQxmqJ7FKqxF6W0Egt64H_jGM7qfxk2xOvsE8BlYCOuO3ta18txidktsTPsB-FOPAAWfcStTWCNygytCO5lUwb03Hj1hDM2hDMCUeycXWA2kwv3XXxNTZkoRpVsK9QX90t5iIJYiixbZM2yUgIuyuozh11nrkS2pE6H5STsK5_jmhUuP5fzF-MioWiFaonUhWu9A40zv7qh2KzVaKntjvzbhPmPsdJYXSx5fKp5IEiXZYrjTD-kTu70KAu2_Bv_LqF03")}${modifiedList.length})</div>
                        <div style="font-size: 18px; font-weight: bold; color: var(--zero-warning-color, #ff9800);">${modifiedList.length}${__xT("gWMm2ImiMRSkFnc9sgIWUcKNZW7HSDM44-H6EIWUq-gaIQyduTrh-tOO1ve5EViEhrrr0l1sP499kdbpC3HgRQLFMUZa2TZ6bCf64OEPCkrJHTrEI0EJsuum32zq5g3lKFVwF2K9QWeLbb-xx1uZXb9NLjlEEMsiqOONtYB42oCJaEn-9TpyUf3is2JGA8z44GgMcp6QsUwAm-8BNYMT1fDtzByXcBCmAJ7KsvTib49qULWhDJsdxEaPSJe2KHIz_LQ98Ufw9TP8GwYBYpp6fNM6u8sTOO9JqVToFlpL2pj-pF81C2d5lVK_PG7svCLUgH5Lac7RZHxTaptPsA3h1mEFlxjhQHz9AzoKhnxUrOVaeZmAPRYRNwif4Cca6USdWTBtZha4kx7-yHtm-GJwy9NoAMtejevCNsj2yEhjyr1eQ2oEudzYb-YrWlpo0-I5baPJBuMUSPiNVmmuLhKq0crDk0fxhSN9IRCpHLxHFjJjkRC_iOAxGJAU_qPYuakXJgvokKJsV-ah_pzPKRgLsqom54TMzR-PEiOwEMoA-2M04C29I7zMLrFWQiHw8PUnEOdS1-RDZUx2k2L51EC_VwSqVvFKixswxbcrgHT8uMAs0fxfBNmpO8hlVlKMY5ZYNNqLDMOB9xoINc3cP4E8kHG5M2s1bp9vlBRc5JN9IciSFPHxsXLC2Cn3GrVvq3gbUchdKfMjaLwdiuargz1PQ4g3gkhV8tMMS5MPzJ37TRq4bTnbYOCTA6CQuwVtKOB5TUXZdukd1sW5AYZi_V_vn-z7cdXx_EZbkdJMWIVBfWrPs_MhsqtEFguiyfiEIeDVr_YNBFrL6AxChpZMU7Fai9YG")}${unchangedList.length})</div>
                        <div style="font-size: 18px; font-weight: bold; color: var(--zero-muted-color, #aaa);">${unchangedList.length}${__xT("NsPAgT8dlSdh2v3CFFaTy0LRp_PYzshAHUXCInM91BxD2LrierRp1RQ9BnZxupYOen4f7zt7W48mLfDknx2ZfS2AOExR7RtyJtaMvTeI5dqmpJeL2xbf43h7qDKb4fCdz94G1GxhfCCq7bM83K8_bBSyW2-UQM8T8BdE4T8ByXCloCi-S2Wm9AE-G9F8vc_Ch4j7xDxGTB-CCJHaASst4QrxGG0nuOutClM0TnyF-nOP8vAi59dv5ZiMn1jydsYY4x_kjRKTGkbEb4Q-94emE-valazdUjsY3IK3tDa9Zn1slHxX0LMwl_8aB445TFuKHNJ3dw27H3iJF1mQxcd_iTn-7z_oQy4lgcMIzuqzHyFPvk3I86_TOCXX0suTJtPgvRzt8o2CTn64nZahWn3t4gWc__iWq6g2sVwuebIGvvx2qy8JGVg2M9F6u13rGmhTtyKVz03dUFZInDeGlWzCSNrqspQO0Bfy394dG3GQT_2VNaPP1dx1BHbQ9yTmZrIjCTgTOoGQ4qwWNmomz-Zw3zddalyv1RH2Xtykg7l4ZXi8VVfNRvstp_DLsCFR51h5o1aKGHBXGekpkGhLcK5YWdu34QxKMFb4iC0yUSRkjPqCxFz0Vs632PX81PvtfN0xcXtpqRXfeA_UtMn6g6wYk-IG_MqfVhiLWqz8nbiGiMU-IAI4ZxpIfqFzBRTeZ9u0DR32xngc05bNYW4sF_DHfMqVlovZg2FcMXCqOZY3t2emGd_mlDS1z3pmzASQTBIZXEUKIJxX-ACvhc4xA85Aho1hcPNFmPfzkh-6uomR5yFZ8tk3tU1DJyc-b85v1Okk3qnmFNgR4NRPIVseN3T93WZMIsl_7eowVIc87ZVyLvSPZRAePl_XoCBAne6liR_kUwMqjcxT8hOKOewUsWbNsmo5CXtvdws2nr3hmrNM4zFTg5qXE7Ga-l4y3MqaVj5VSpm-w53_cFvfAujhT9HMiqV1AT1mnwEFH-3gM1Y5PKIxzGA-w9TT7ttrdu8vwW7_JWvBjl061VF6CBJGg-ocGiS1rbaMNvmPWkbJk7aypC0s2_J42PP_V0EEUefgOxmF3GFmsikzmVXj9J8JNhyIGFDx1t4tBwxQ-HQ7kgqYrwjxnRxur3OnmOICp_76RV6dgDbCPeVsqDUbOxXtCnT1tlTXidVifTiwV0DeK96LVormoEjY8f0szHXc0XbLBY3tn9UnE6xSFGEhnLuIhAxJAXo9uPkUBJFvTsTMhCTaobGAO7Wowvdu6nABG6HV3-T6tL_13mgCC5WMiFGVbjlyUgSpARmgJqt4c9_uenfdu6XvyFtnUay6dDu_3LDBU-8rFIRXZi2i_sehYESPN8JsHrKT07HZWuBTbmy8f9tR5zt_8fMH9J7FjA7Q5CYvXMfCxhp0-vJXwLA6S2QZcfNNT1ooaMBt7WwZML1fOptlSS3A8_-m0XT7ehN9H6YR8PttFu0Th-TNr2YRFfO01aAPnWHjqgeZGJKhq1JzKMhLnfSGOvIdov9Yr-05RDkUx3MBriWWUJh51NIjU74AslqdMAOZWp-3woW9jMxUkmwNLQYryOl9zNmgigaCb7IdI1QfIm8VBHXSNFtf1z3sXZEv8YpmMP9M1QrwH5DAHbOaApaIEWECQNMBRiTxe_PT74tbIm-DJn4oY5q9H_wtLe1kaYWyksUT53BaeNjxlSW54YtQPq5bOHxKKXz2FC0muCE7gewP6JzSZ1XuULXJWvNhWtWf-BAM0CWBIxif2ShW3M-M9akKNQR2HGQ1bJU4Ja2gGpSkJL_q-hvmlgAGity0X88rStX3yr33xOvVWkOzkeHQ6zOwaPC7m7LIP7nMCThpGcqJHW3iZY8ZK3j6DqVSLMFu_NtctaUWJ_Ds6SHGctNktOOt-YyEg9COo9MIFg7WK130GqMDzKbyC0yaklhzaY3ddxOgPW-yAYZu5LhCCo6Gp-MmLiezm23sspKzMj2U_vv1zghaHZOWpWNJinbkcAOv7dMGt2plEMVwAQCxzgsCDUbY5vsME_-MYwF4k6bTfc7Z4mTPsif1-S5REFwUvobrTwvQpzG3nbCsnV0OIbCTogdwxl3ZTVnOPJAzky4Eh-sB6ZAph2v1eE0Fe1XHFa8zz5LTHXLgn-o2_T_Idv272EU5fc1bKylmaJJDw-Qp2WMdKT_fBO8iUQCwXttDyjsDgl1fwnvBb0KnUN-9eM-qUzi4I4MY_Zis2etePYnhIrtPoESdoEu9-ozK5J3bNAjq8w08-BCvig9jU4lwW2XdjANf1IW1hRKjUxjYgt_kf6U4soVclFwrFeBu-yXghaK69J2jmdfJ6Ye3yIafkTPMvBCvPMJmrWrvBoYABNVgdVlBunRVzVjF03S-BWe2Dv7s9s21ZtgTQBwmE_0rqgFrf_mxVE0t2ARjOKvN6I690uwtsU7NjjCvhluHnC6QccRtKB1TUGCJ-KSWhvMSY8DMqAZ_z-WqkVKdIMxJ-i8Rzn4vsgh5hq19LjtL3H7jsSR2nhQCIlQdLZccBACsr1QEKDIQAHRDsecgXszcnHiRLbBjKvmanagTqyvAg0LEdDUmLNRyzxlRB-LS2C4a2NTiV4YMx892k084IkV33h9L1YxHZAfmx9rdA8oA1JodZU6l2gZdsoeNxTZZTbH-AZVpy1QlOIrhJl-qPVMxoeKrfHMulM8gZbPprsp8eeHjr4SKtQa8Hoe9VDdct9r3kt4ybsaP-sQiSk4KpTwQRpKuieQM3fCmpMLQT40-6F7Kgp_AGR2E4WkDbTsUf15vlD6tLSfe57lZbJu4B0vbUtw3o9MmCl0MBvdVzxryw2z")}${onlyBList.length > 0 ? `${__xT("fmOhdl0VShD93iqLq5SrsgCw8ejFwggrg7qbRNDL1USvRj9aq9If0GIK3NjteBz2zmDXB_uoGRvCdMPOT8wjfTql5_Zk-aVWuBxTOOunHgFibY_WKZ5fP-kR6rdloT2l5HBTT7kAW0hUvh8LYQUuL5R0odtAKIOypVo8yXakTQZaYZzN6ZpUBRRSjfS8oLQvr3LYFWM4LD5Ni0t62cNyI7yuWWQVhWoIVuiLfSrhyY7hZd4jtkt2D36lGmoaYaR9eQotnLghvH_m8ieBgBpJw49KmhjxdBPBwhAftdKuPWyBBqKsQcVTZP19507RxfK1edOABlQR3-Loi1PM6g6f_PDL1UldK8N4nI1eyapTd1iJNftW1TNLAiY6ZCAKSm17lApGIqIIFVlVAF4UjREGj0AO8DhmzTpyWDF0OyaMV2ffknJ0N5NRYSScDAe2c6ffCQQKc4eSLirN7O44BaARgHa1_T0ZqXnd4B-NLkQegepzRyvsvA4pAdTgUTUfoWqE5Nr0rQeIralA1edMlBkLBT3mqLuCVNwmS4Zo2-unR3-gI__o2WkhM2yav7BPx0h1SaFM_x3sFvx-aY4U_W5qElYWgB18XrPL8GCmJEIJMGIbWzM5wZj-sO9LeD_dctURkHE-qdWe3DaiwEivphS8fYFcATR6bFxyASYhJJcxINFbcNNZcGCztiCLWLiPJMmSkoyi6T_pZCWAxFMlZLrxo78exhvzUSavgJ3LN5wDSF-PrK")}${onlyBList.length})
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 6px;">
                                    ${onlyBList.map(p => `
                                        <div style="padding: 8px 12px; background: rgba(76,175,80,0.06); border: 1px solid rgba(76,175,80,0.15); border-radius: 6px; font-size: 12px; display: flex; align-items: center; justify-content: space-between;">
                                            <span style="font-weight: bold;">${escapeHtml(p.name || p.identifier)}${__xT("pmiY_Dr_xnEndRaYxkxoGOq-7RQxnIyQz5MyrIiNhJ5JseqzISFfIwGvd7rQDbaRgwyR7yEXLRy6MR14yHfMiT8kP8IDjYIpcyQ3vpKuWS_u5D7hFJuPiBFJst4O0LY7jTF6VbwRcCj_08WYRTjqYyxZ4kBnT-H5xCNKKRt6J7Pt9LlpiddhW79oMAo3Y74kmzFWjFrQg2XE-YSPDhh20tFWQ0d1gqB33CkUfRcZW2YvcEhpDEUrabHDLTpAZ9YW1nJM7zSR2o6n8z")}${escapeHtml(p.role || 'system')} | ${p.content?.length || 0}${__xT("6Jan7zcK40A-mIRxHuDw5rW4fTSBGBB6aib7LaZJMjq4qwx_XXKjV-hQgn41HrN_2PXDIFp8lonQl40sUWlpa1bE6mhB8U0zVrgrLJjOhM-nlljSweBdCZb_vaK_a3BdKK6U_F5PLEF_KD3liIM6jyIFDwmkHoF4X_Rd7Q8DQDzJ9sNRq_3zJOsH4KOEsi53Hc6cfr9ZnZ68FfiVko-zAxzneUt8tjukV0k6hUmgG_JnnGBm4K99CVZE3VA")}`).join('')}
                                </div>
                            </div>
                        ` : ''}

                        ${onlyAList.length > 0 ? `${__xT("AWF12TvSTsz4AsFDbn5tX-4i4MtrYhLmExO1r4qKbmSOdaH-qdIFQW7u0cbdUtY9Vb3W6DYlVZscDClNi-OJsd0J71KFQZ8EYcykUy_EMHE5eS6aenNbdgIXwucYajrT9dE3FNxEPyVxThg2zYwPiKtMxOsMxQeNx1VhIEWrdGavisk6PX0cCjgPWY45yIXQ-ytTNOU96tyEbmJv0DDXWgRtlfuNcPRveJ76vR165lOYez3nJiNwrtHvNywxA0naQd-TDVahAUbSOZD9qwVtFOtVsEpJIsQnmmn7nxHT3VDkA5w8C71zSe3ZS3owA1Q0-C9ML9gb0C9iePHe7Doqk2FpXLuFHmO673KTishcemuMCcPUmh758hTlcBEiQEKD4Sqvi5MCzGOaJh-74G5eU-gvDsD_aLrNLcXf6bNH1Np_YR0dTeTQePVFl6JMz2kAYwNdj3CEBc4eNyBO6II4KKJo_4YVEviP6HdDtRzC07RhyysTSTCM94cj7yFdtgMZzvcpD8mI-79W6d1fm4ZdFPnFPka1_bDuxOlgQFeh2Ii51Mn42ilgMz5npF9C81jlBYhC9msbCpZv3FwEnEYCnezWTk3E4nlEhQ4EAyxQoxys0dVRwNntl5rstIb9y61t3aW3HsMkZDVu1oBO0hI2WCfaUEaV0KxtbmfmkpKiQYh4vzzJmC0sgAoUI-8BQnyu4Cirzrjz1IC8jtwkGhw-4iF0EAILyQGIKFze5kB0Qh-glmHb")}${onlyAList.length})
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 6px;">
                                    ${onlyAList.map(p => `
                                        <div style="padding: 8px 12px; background: rgba(244,67,54,0.06); border: 1px solid rgba(244,67,54,0.15); border-radius: 6px; font-size: 12px; display: flex; align-items: center; justify-content: space-between;">
                                            <span style="font-weight: bold; text-decoration: line-through; opacity: 0.8;">${escapeHtml(p.name || p.identifier)}${__xT("aUiJwk4twz_TJY_vRkXsudTvwvjmbkkX5EbnJzorOVcQZ7QxIuJuUeAO7YGuYzEC1SL_Kzh3TltMM_h6jDV7HCmrQLTVJ4-xxXUMVX2uaSNNULBsh1FRrMfqGBgGCjWFaogH-Txwm32IfKkTKYLOWz9nauuF73Y_SmT9rE8nAo2l4slTupkKT7sgx8FGEB-yJeG-_H29_neFGzbguBcti-htTAJrCg17hwuV_iH2Cf5FkyFTg1p9JchDO8C2wv68P8yJ1lQI-b3Mafv7")}${escapeHtml(p.role || 'system')}</span>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        ` : ''}

                        ${modifiedList.length > 0 ? `${__xT("BJf5B1uShUwOoiYLPbsz9z8eMYkBSxLCtcOEbjqboHyLZJEOC3PC0x9my-g3f-pB-zjIFTXjuZeIXE8bMG83-mlzMgXb_GGY3t3DZzurt0ObK8B31yLNFMEmEj3GPz394xsUF8p6ZvSAqkm7i_QntC44jJunRFZ1yKtNFLUy74HhsHGGikG3VNTuRYCF_fn6l9NMqH0tugII3Sj4lk6F2aI_SasV68LX-NPt3j9JVsUlESza8wkt9nAvMrVYeIP3BIIMhC2NkKVX2_KyYM_KR2Z4Dqta5V4o0aPBoKO9cUoiuhYz8IwraraxJPEz0GcNgnnPowQUeklMYTRCoIDUuB6iKcT5R66rD14dDqRzBcYLKK8CptYjfZchkEJ2HCbw5KYO69XvuxwcSCmcmZzn3a8SYFmVpl7vxiV5XuvKn0GBr9X-BqRrN8j9rtHzjSLSNSqR5YZ29AO4sNUksTesTeFeW5p0Jv7zvMNoRyuJmHKcqVh490z6KCDVvKhpiIE_8skV0MkfQ1IPOtzGXxpGNj0hUz0TllEQJmgEgYy78K8O41N8u9DT-xRZntneTVFvjIFvRCQhJfEubXlhH-tn5Q79inr23SpxkilyX6iIHGBCotHH6c-9fI5aHAaFcVgqfFl5VX4YHsAhhF8gXRI9XPvoYuIKXbW6SP5NxJCfk_zoDHFVEhyPtbkx6sQfw1RYYFqZEuLc6eBY3tf38Ovie8hmahKFXLOsNXk55oeyEb_vh3P4Jcj")}${modifiedList.length})
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 8px;">
                                    ${modifiedList.map(item => {
        const name = item.b.name || item.b.identifier || item.a.name || item.a.identifier;
        return `
                                            <div style="padding: 10px 12px; background: rgba(255,152,0,0.06); border: 1px solid rgba(255,152,0,0.18); border-radius: 8px; font-size: 12px;">
                                                <div style="font-weight: bold; margin-bottom: 6px; color: var(--SmartThemeBodyColor);">${escapeHtml(name)}</div>
                                                <div style="display: flex; flex-direction: column; gap: 4px; padding-left: 8px; border-left: 2px solid rgba(255,152,0,0.3);">
                                                    ${item.diffs.map(d => `${__xT("zM_gs3Gr4ibkoeMGeRlO9ndvvdEdH-oomtYInBdyCeMi75tnXviNbW3A84Y_y-PCPn-rV5zVFJDKmOHJuUtiaN1HzDhk6PS_gE_dX2Bwl5IQyOB1FzPZDTHgX8nbTK")}${escapeHtml(d.desc)}</div>`).join('')}
                                                </div>
                                            </div>
                                        `;
    }).join('')}
                                </div>
                            </div>
                        ` : ''}

                        ${onlyBList.length === 0 && onlyAList.length === 0 && modifiedList.length === 0 ? __xT("iw8ADB0jkq-Kyxt64rsJOaabXVO9rKNDX-ITUfFDSNLoYbKJNHuCSM0ZoJ4-qSZGOWoXpOYsLhA9AdS9cG0aXhY_XXSJOueCGrOFeB6NB6PBlAfnNWERxScTD8UvUqhAiFFQ9e-Sqijx5HGg69NkJNdTqo5Rnn7AZv0cqnblNUNr3myOoWTD6zI6Am3MPgeOmbNA-t4Ls23tBp-XELgie4slBQ2l-3lHq1jH7EOMR44bbCWiwnL_KgyX9HnNWN0QGeEIhtJ9ElijtXR6Pl-7o4sAQVJ34ORYBhj8_LRI-rEPqMna-J-3EnuQTSue3YWxm401cXwDKd8MEg3ieTu2hv92fjOnUnDwCgBpPAbPoYBUHokbRjjfGXJ9ZFJu0bsue4vC46qmDMwHuOUpXCue4YyhyKuEAvTbY9A-kqppZkqM3eeypU01ZoOWV-YAEO5bbrZiv4zOJDAogfAl0NXLrYBg1oN6jSC8Fwv0nQkqDwLypRvYmEvJ2ebymbvnjun5a5RewkHT0L5Ux5nHID3RbFt18gKOOp_zA6LqShxt_Wk6vi7S_aRC047_LhVQw4jbZ25G_kBnkFALkhlVj2gFqaAHxQVQGu34QQYdobtQruzIMvPJup0uFWnDzWbUZqz4zFzq6GaxCgH5vjFrR_drzrOyBcewmdKwu2wPYjyohJNYKNlGMfU2Z24l0Q5F8jWf4nf0uDxO9jRtxMic-EV8t7t5uWNJ6R1uyIEMtNLtuLVX3QmbNMhbUeJSKzaDOUQ7o6qIQg5fZUMpe4pFRzviTziFFdIF4rBvwZwtulZPhCeaUFud5sKO-XGPEZH_n_jiE7mfVTDvcmdoChaFHzJKO7zbtgO1aSTliYhkAsDyq5aimMxdmY2OqGLVH_2k5rb0tH0Q1u4sJH9ZQAx9fwQUyMKybNxztRcWD1yKtgkn-3kDGwovWHsRy7uD") : ''}
                    </div>

                    <!-- Markdown Tab -->
                    <div id="zero-summary-content-markdown" style="display: none; height: 100%; flex-direction: column; gap: 10px;">
                        <textarea id="zero-summary-md-textarea" readonly style="width: 100%; height: 320px; padding: 12px; background: rgba(0,0,0,0.3); border: 1px solid var(--SmartThemeBorderColor, #444); color: inherit; border-radius: 8px; font-size: 12px; font-family: monospace; resize: none; box-sizing: border-box;">${escapeHtml(mdReport)}${__xT("8ZgnR376lkWbe-bcogNzrw8k1vBt1zNC7epqn718lM5ForKjWIG3dpxkSfsFoJTUriAcFhnUosvVuVYgB3qDqCka8dmRxPkrMBx2tIgfxIPpK8-y0POFP6Vbvd6vBmT_Gt9Rl8WMfpR20FKH9qbswOMI-DBThj_2mcmR-sV6coX9ivcsXxW0SfufIotM4v8heD5Fd_6M_vtfqgbisWRIir-M2VgVj4VKzeDYQur5m-r6RZ-ZbSxZTjRIaOw38WxwLjAev7twFz-bxjfwbWKc3z1sjgV7Gfucl8_P99taUOHC85_p9HpPWBQox-MDZObjQ3dhG9J_QdshOUiQpRWGkQ5cmsS358zCBJKGuqPIwABygLMmb-uDbH6DcrcAqL8mVI53Za8P0k7JbBgTF412AzE8qM1FfnWCjiShMe_Nq4oSVII_ToLVfIxNiYhp2WYZtIDnDQQ3GZtqkeXa9ZuXp2EcmOKjCzl8xwmBv8IefjzGXmOFSU78RF6n-siNkZ-rffRUPZt-J9kqE3Dli9BcDi6oIS71DgyUPpgrq8MaG11_qluG4KokRLbJiSufPiy5Wtis1_yc__tZWKy9JgWH6CxcS73tl5qDdRwPY4MZAC0Ukbqk20h9ngdjg0VisPt45Bb_DS_HGSGLdhrc_Aqf2fvMyjKLbQ3hsq2aZGeIh70--DwzTY2kBt8XX1KnyCPt1Drl-tJoMKZ02Pd3Aq0YrqU25pe2_TCXx0PIy2OKjAz9IggSnA7L2DCg-uEDPkEinW3as2L0M32Ro7TseU8-Csb0h765oii3UFVZaNH0fI2MOplRlEbnAqYtdCE_cwZ3YlmgKFHlEW4EfgOMDU3TRbTrw_G1lh_IQPoJHPT0DoCKCOwFfRffnvhbAZc0FFmIOCW_kfw7l8qgpyTV51tOOF9XKvd2fA_I0Y1nQ52-RZoYH1ZbATDhYI4fn6AlWwL7ndXA6AQi1ZW60kwfO9Ybb8a1bZQF5igWhEZWtNzca-QcmTypwdY1cI9y-ufZqp7EfXm48UjCTPdoJ8Iae3hNUDwU_rEvLFE4TQl0v9yJ3IMKqt4e045uSSCx47ZlJBhcp9vwIaTx91Vn9L2ori3fujfo5r-3m28gR9hG6ovTOB3kN799PBQmGvWUBNWk8YrXXyh_dfIGkEMd2NJzzPzhOiVbF1bb-AqtLSW8VUKXEL_GfIqzZc8g20YnGTBUmh_DAcVCakOq1blCXBwF1IXTCvsSPNCIBHurX7K1h1yjAPvFrT8QpDJ6Kfme3bKWAaWJRoMJJgNoBcLIiyu0kesp1xiE-i5_ehvrNw6bxBnuF_J9JiqvfvIjvjcbvBlie_4kUqYdkNQ3sPW52F2Hrj62i3qa80ejbwoYo_wRPPWdt0GgMhFKPgb_weI-In5ahBBPwFPYUbYQFdS001G0Qi07dqvwuSQ8XSxSAMqjMP_JBCyNS8I1Vi7SWPbgr70GlS3W2UIMHyrlimkU_aiFsY1tDeVcX-jhJ0F9raqb8bR2JBLr73TL4CMWwZ__08XLPVRFl2n_GX7zCTM0WtUQuKzLEDA4NY6lbpvqaRrM3y7Wm47QNSWsK-Ab6YbuOq9dUXWaXArqr4nbrtxC_pbJ6froyMKTFbU0eF3nAQMxs0wxh_bXmLIdvbN5eTdn9YSLLfKN5EdbPHaUKoIazJmZkAveYaGum4kaeDvw5yP5IUK3qqyc9BEIsGbHUFXW6HN2zxNfX6UN9btPtq_O2HFWLWgKPIu5Pnpdekf-jGVV92PzEBJg8bfpL8I-XyJb6hBPQrtBnomJJAD4r3sn0xLDnb9fnE8s8q867PTMLv8XlUoTJJ2GSNl44dU80v7FV2lUBRwC1Cw37Yy26GlOMbq-18U4FzRyL6cuM_C2VIpuDE-fYSLrqyCGGiSzoTEVRsNj3LU7-_VNmm14EmJhJQqBAlPi-bPzRvn7TXMevH5eA3aSqh0p58ekkiItzZxx1t9-IikVkoTop9-F0eO9rpEm2lbZFCDyzNTjLJjLJKVD108DMnLjn7z-i3Bp3iCxuGpy7ZvDynF8gI2M2Xo7lHO5u30S0M935WnuAEvB4auyPSlAfAYAj2icV03_P9YoENaXgzCAU3fRFyJXQYAYXuDPM2CO-xUdtFU-_7Du6Yp4mbybAcQ7mFip9eph3dCSAoiYeO4Cy2GWeZaPZkBHTO6tE55yDdwZHQ-7dwGavM-P-7D-rfRD8HTq0cOzjkOI_wVGosxzaO7F00ytxZDb20880BP7Vo1j5Pa8zl1wkQ2KHXEUt_n2pj6GmCtV4FDyvQXEvv7MDLCS-aYolAg2P5RxJ29FhpOH2-CBjqw4wq72ZrWNEDWstH3g_MQW7HKbADQj9j5ONn_lyZQsqaa91_zPVe4ICsfBYxwwev1a1KVfVmX8AJy5Z7aSsgoRZBfkvue7lOok87Rj1mqtakRIUau05HuLadW_KD_eczl7ZfJoWZx4EWojteOmprBaQOuo9aUSFMPjGmCXbieWWp1PCfwup66Xj5ui5DxvBHV4e8xn1QUsTmnUsTsViYe7vovWWdadzkxnzxLqJj4AbABf8jwKJ7Np8qs0WF0arELL6_W-lMqTVFXnhUKElFbMHKKZJpeOF7W87myQ2e7qOTfZgiXo3gzTMeLeGOnaSbSziJmjprnl7ijqXHCWiiD5yWdJbxWdqS2n_32F7ViMu9O6-w6wA-5VwVlUYbhwLX-WJIze9jAaaU3CwRrLqSWRKevopDZMO_j23B9Olpf6fDCjeWWbuKsKHz9vHn9NWbZ8GKoKSCz9D-GZfgZIxNVkHFjGPkHwcBrnrhzrkjiy-GDP5q_8DCbD1Nt1Cqg36wAqtSUqD2Lr1gf2pEwbDmsMVnmT1Wt7cz5MMHFXDknQMmhzR8AL6Lgdc6sYvlEcO-XJ6bAkP8v_M8AOM6bSGW5Z1kAvLz_v7r7cMxi_eNAz9VXbeP9gWEB_IYvCOBa5c6LkA0stVzSRRuMSs76DIyxD1dybuNO-yh9uYYK9JzjF-_Ehs46hyBdhfaQSBWJdob6CreiFH1B1sc3NjWfK0k0j4AC7UT5bu46GGuIQXw6JgYCxtEsQ8ge_XMakoysfYU8h69yZhQZjt2juBbs3hrSiXWPxVUpbbP2ngT1AB_spZEd2Ji1rIA3SLheOQqKOWurBVflTpWGxPC4wUii8o14s4RcQrc1")}`;
    const overlayEl = document.getElementById('comparison-overlay');
    const outerPositionStyle = overlayEl
        ? 'position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.45); pointer-events: auto; z-index: 100; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box;'
        : 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: transparent; pointer-events: none; z-index: 21000; display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box;';
    const $modal = $(modalHtml);
    $modal.attr('style', outerPositionStyle);
    if (!overlayEl)
        $modal.css('pointer-events', 'none');
    $(document.body).append($modal);
    $('.zero-summary-tab').on('click', function () {
        const tab = $(this).data('tab');
        $('.zero-summary-tab').removeClass('active').css({ 'border-bottom-color': 'transparent', 'color': 'inherit', 'opacity': '0.7' });
        $(this).addClass('active').css({ 'border-bottom-color': 'var(--SmartThemeQuoteColor, #7b8cde)', 'color': 'var(--SmartThemeQuoteColor, #7b8cde)', 'opacity': '1' });
        if (tab === 'visual') {
            $('#zero-summary-content-visual').show();
            $('#zero-summary-content-markdown').hide();
        }
        else {
            $('#zero-summary-content-visual').hide();
            $('#zero-summary-content-markdown').css('display', 'flex');
        }
    });
    $('#close-contrast-summary-modal, #close-summary-footer-btn').on('click', () => {
        $(`#${modalId}`).remove();
    });
    if (document.querySelector('.zero-pc .wb-diff-head')) {
        const action = document.createElement('button');
        action.className = 'z-btn z-primary';
        action.textContent = __xT("nl3CMqwegC3");
        action.onclick = () => {
            document.getElementById('close-contrast-summary-modal').click();
            document.querySelector('.wb-diff-head [data-update]').click();
        };
        document.getElementById('close-summary-footer-btn').before(action);
    }
    $('#copy-summary-md-btn').on('click', function () {
        navigator.clipboard.writeText(mdReport).then(() => {
            toastr.success(__xT("3OGWgILM0uyFfwt-P4CpGj-FP334X0"));
        }).catch(() => {
            toastr.error(__xT("tlPJlFHZAAh"));
        });
    });
}
