import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getPresetPrompts } from "../../platform/preset-api.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { refreshComparison } from "./refresh.js?v=1.2.0";
export async function showManualLinksManager() {
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    const key = `${nameA}::${nameB}`;
    const pairLinks = links[key] || {};
    const pc = !!document.querySelector('#zero-preset-manager-panel.zero-pc');
    if (!nameA || !nameB || nameA === nameB)
        return toastr.info(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    if (!pc && Object.keys(pairLinks).length === 0) {
        toastr.info(__xT("ROmKyNQ2RyeTEJd2fbXhtZ4A4Rbs7OllzZK"));
        return;
    }
    const promptsA = await getPresetPrompts(nameA);
    const promptsB = await getPresetPrompts(nameB);
    const byIdA = new Map(promptsA.map(p => [String(p.identifier), p]));
    const byIdB = new Map(promptsB.map(p => [String(p.identifier), p]));
    const rows = Object.entries(pairLinks).map(([idA, idB]) => {
        const pA = byIdA.get(idA);
        const pB = byIdB.get(idB);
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
                    ${rows}${__xT("5t7YBh9PcCS9Y4YsDqzaDDOrpL18lPzqCk6glMqna-9AugGk4GmDU8ekDLoTTNU-v1N0WcILw1eM9fyQACTTqAPHM_2WQtKeLXu2BTYJ87bkjvGYkeEXk6hZC-mYLKz-nybpAugShpyUgd5FmtzeFC2hilzcKiLKD5LqrOvkTqyX-2dWtVTElqzR27TKFj7lrrsO6uq5V02nP5_sdN6Xh2eR9M-iqV8daKiyvpt8eSxkIIDNI9nlxZ2vkcLrZwTfnROXhb7UsEJBWxX2sJ_tcqXLb1xQnfsev8B4eXN4p4PgC5NhkuD2Pgjcl8LME5MWE7suLp2UyCL5kbxeKfaBAnV70iVnGWvuMtTiLqatYUNbD0TH3Ecr3jWKdbjRYZBgowGVmSuqn08f2CH3xmhldSm6nt4ZpwFrTmCEM1nk8Aw0ZEkB818JXTumKD1Z8Vn-vEquA7w99CwNlHNOmZZhqMjwAXb7PG27NuRyO8-Ku2IxeIbu6LBS8qBh0khFukhUSuNJs1tljwZ7eRjqiCLXzpcoLlzET4jrosgNZQdAWG7ngRvha5NIx2cUW9YXLgROkfV6WhCs8ZEGqwzoFjtBylQ4oABVKRXYPotxhSXLvICWXgHCQUU6YE9iHO-gZGqjLhcsh1CqLvf2m6mHENuxhjK1Shs4oAggZx4yRJFf8-N8DraWJoRRIV6zE4TemEufcFtT7vyFE0dfMp19FLHmAQP55seFNxmV6DLFQj54OCKpyno0NPUZxIY4QQX8rd84CZnMn0v-LJb39JaHT0XLk15c98ZXT9bCRkxCgyPo-ozD76DUxMCNbYDafFi9cCct1Citkbg55ikBxIDTgbLAqPdY0gber4b39bKs6-jsPNHnwmSSZYnlOxVrmINcmR6M25Y-zuPgMn_yAT59JyaKmA5y5L8cwMBfkGC9-ejN0EOMMCWU7c9oHsWPwsDZfPVe-_lgSebRMDVvG7zS8XVaNMV7oRsAWVAjKy8p9NkhMPwoty2fjiFYghM49-DY-FTXwZIFz_X0_Aw4PXhHeXOAJZ-N0EDAt4LhoSIivaWg42w0Kynhi_mTQyV5SXfO_I0KskDId-Le20hETWzkkBB-cMUGHd-jFekENLRrOerRkgqAgqpJuAzYRnzXHSNxohm6DpSnGJjvGCU-k_5d51oOZIneMSpqOKatofZpxshEMsouupGSR--Z9xGojyOUrDddqEac-QnZVoOcVvQnjk3pnUMA-rOUuY2YtM8NqEUSuUfvP_XIyY1y0qkx_Wmd8cNO3tdlWXzQDn5bIndIhXMuPhUNz5-ESZy3ZRKRuW07FHzhO08MixZ93UQ5kVIf833GRkEkZQA1cOxZSQo84kBK2-5RJ0xX-3-tcUdxaI_4aVAoxNNchmeDizqdf334UiEH5pTVpqdyy5GsuvxDsP6dNLxCz5LhVXeEZ-F191SEbXZxWQi44zUBHZUpaWO1mQu3BRkpwq6pSdcVZ6G2BeZg_mrZVq5d6aDxUrIb2Wvp79xh0mynrg4UqaqTFjFc9J8UyLXC0xo4ZQNXvt0vUkOxy8kRxRj7GTDMejEWa1_nsNilRo30TjjTR015TyKoz4zR3Q0oD_C7p_vrtjIKZdVeaPToKER6Ds6L0gkSRTqF-VdWzFb0IYaKIYOIRHoJExKBupNUfgGR3ppcEqGHAJ-1D7P2z9y7VyVREIi6fbKwmpFtGUm22JGTH2Z-AXmL119ijIMQvctIHoaUCKFvpRyojbNLqF7XHE7E")}`;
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
            refreshComparison();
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
        refreshComparison();
    });
    $('#clear-all-links').on('click', () => {
        HistoryManager.record();
        delete links[key];
        localStorage.setItem('zero_manual_links', JSON.stringify(links));
        $('#links-manager-modal').remove();
        refreshComparison();
    });
    $('#close-links-manager').on('click', () => $('#links-manager-modal').remove());
}
