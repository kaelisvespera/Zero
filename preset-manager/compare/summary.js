import { T as __xT } from "../../textTable.js?v=1.2.0";
import { compareEntries } from "./match.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
export async function showContrastSummaryModal(nameA, nameB, items) {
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
    const displayed = items ?? (await compareEntries(nameA, nameB)).allItems;
    const matchedList = displayed.filter(x => x.a && x.b);
    const onlyAList = displayed.filter(x => !x.b).map(x => x.a);
    const onlyBList = displayed.filter(x => !x.a).map(x => x.b);
    const modifiedList = [];
    const unchangedList = [];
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
    mdReport += `${__xT("XNVoWL4NUvkSzs8S__Bk6AS_GZXYwDjheZCx_ms2")}${nameA}${__xT("VoV_G7H3kZz")}${matchedList.length + onlyAList.length}${__xT("VoWASlZkn1z")}`;
    mdReport += `${__xT("d3JkammyScqFR7Yo2FYgLJGGbDniLJPhE9_0DFzWsrK")}${nameB}${__xT("VoV_G7H3kZz")}${matchedList.length + onlyBList.length}${__xT("VoWASlZkn1z")}`;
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
        <div id="${modalId}${__xT("DvaonWleZn9ouqNsmwjh5z9dGYREfu1yyohRTwMaJjczR64Q9L2-M8lrRlcgJAv_1-TOBcYnGZoJu3WgCFqU3fUBSjsnYmecX63okIN2yRW7PlK9OVcCK55PdChSBeF95Cr1KPpknGHcHPw9jL_Wvwazm2M1eYhKR7aefjgylpr6TaweR4tLMO97ryeLsmC7VSRVNbJ2mdGQaI0G_DQRytjCYh8sgxZ2VnW9Jy9xFop76Md3w_blVXGjL3LzyL5D7-c0J4ffyKMdQvw-ZCX0K6ZhGP6YVAeQqxmXb6hYeosMbl1z4nl4M3iKjq_nMTGIeYlUWap7eTkehTJui5lHY25mGDiLS2nM7Dwr20if1ih7Uj7gr6Q_KoPEhUxT-BlbAxctI12BUPL6BOcf_51uDP3Pxm-z6ZoDfW1-loVPiVS8bHrB6USeJgupvKLdHHwN6CBIkDQk_DADmBOKU-D786ZkYcnzfAaZdGQEGVPCB8dMgwhZ509X1mcQ8oDkkw4KpTLTR0ORaowXMAOkpWqYcqxBLEgVSkSq1E2bVqjFOSA0EVJEHQzETmjeeXwAl6o6DBctSREs752ZDrKqqdbz3BgE3R1zC8Ng7_ZkHMUuPpXJRFZummfsJLI2O_MOUcuKmCVdQ2UmsWdeVGw2LPMhwlxqCmzsoXX_RiyUT8Yg7uLiw8EKj2g32dK5u3pL135A5VsCT-gNIJmV0CeKjh2Fk1gEe6arKcI7hrc8NE5qC2TxCUAWFPWZkyhZwxSlNJLaMNfSJ0PR5f8dc0rTb71bUSPc-EpMzFymBlSFge4xJ6H0vK-OvCQfcg-t3Kjg3Sn8uClMgztwRI3Lu8ZrppdoUYp39JQGbt-MLw5ukG_qobG0dCxq3lSRhjI83lFh2YyZ2yapclI5ODhzRrcAnsSVrGJ3_WQAxANIgASE79l2Pa6NP5FZewzCp1QkgztYGErIx-zUbaueza9KsNAu-TDYGtX6nUZ4KNBGGpL8s36YuzTQu-jjjVYTwU6lKxtF5bUAsVXfZXZHdbGfvBKaIl9_wMKLgOANIIsgWobPUySeaUb-o0TEWXtssx9yCPafqOeCzPObTYbjpjSj7PpPLg5oZtpXULnyPlCcZF1L_ZsxkEyHijQrEakTzdTsiIZ64OsCJsxb3COdl59joFaIpdQodLhtphA_j-3EqjZZbwVDXs_piknGCZfGrjF76Un8VwkwdSk27kyDrHa2VuNT0PUE0aWfijyYwctuGDa02mTpQd4DCzRcgbOVVLn771tN2FbVNNfcAvP3ibN5tJw4YuMgJDr_hvCmr2a5aNssMweE519LNIo511K43fFcx7Q2i7DurSy9DL2iZkNQnsVwdIrC61jQxu9uJev4xKhYnEaZaoT9dk-VLAd0jRKnHW0ujKeXUkiXnI6WAeq2OBGfZSqC4TWJkKbiS0EeEpc2xPjnbphOJ4zUGdTPR16mIRbrl3jnCVfPdzTrg25koL7bIwmj1WulyiKTnqLV7F1HR72ARPNCd_nu9ZWVia_Lx__qOqu3dCHrY52HR9mZ7436dl_vnf5_XRXupjoP8yYAk43jujXv4p7dcTHp33DfZWyWIienfjXV5jBQ9ctfip1X_89YIdl0Rm1OkizZt5yN-ZqbghhmWMEw5V7BIBMNTeGHxJC4rUk9JUYBUuuhLoHYLc9zUtUXyOcHeoKx6GonScOOwJn2PaJ8y2hT_My4Fmhp3MjMYiBSZtaBwoboJRTQrpkGmyhcklnJw-tXo2xcjD8sffJ-nxGaxxVtRk0KN5zAY9uYOVep4oi9tUvoKK_EzU2G2N1SoZtVhhffjv4_4PH-tzkDGaqUlACpTdRGh8Vs-oqd50B5qNidmX-AeDRBF8KLqu6SPhuLSAXURxcR1LIPo4xF_6zZmwXRTuhma_vynwpAddtZHNjKdzArMX6ZFrE5cf3_A2iiTUF_G8B57VaBaCmKR1oS4tdfh5wLlSWYYeJOj1OsJ8rYrMzot3NWhYBQgRA170YDAYlG99coyJX0AUJ62_tdJWTGqDDFHQ4y4LXYd13sl0VJizZ0uOSiTJXnHVZGbmFNnufkW6jJoutFa-fYd9wmFoOwgjs8d_wIpD0eLK3s-fj8OU3DhtYtqvqcChxJBJyhxh-1W8fwRWhgUeDN8vyd8ZrUSPHTfTDuMKJ-6iTAH3JdbgXuHTOjuUL8-dLvgMY94QfmY3A8ZTUgd2qv5tbeYxmdlsLDCcQb-boKBANs6YZ4lyIvbfbGd--8Axde88IssgcGpnlrGgpoTL252D0akhDhlC5CjzZUA7jhlCMSR6rYaz2v8egeqsAoyOFXYQ5jqwIDRujDdz5ACqWRh7__goqTLVZ3pYBGOMpGbIW5A_mAh88l5ipDTZuksWWXADG-1ye0M1Y_RgjBXZGAAvA8F9zhQ5WPvnh3CZrVjHF3KweFOnsLVtiR7DaDGG3M3L3_epHqBk3TBxUAkVCAJ4FX3e4ws8c-NiS-Jb9QzAOx4p63agJSOF2WhfqTwcJ774Q-zb4XymwW1Egxj9h15sf-1EwaKfnKTP7onJ5yxVys1kFl-VaY3gR_hHL3Z2BFdO3dXlseMn9b0q0XjeXoNdUY5ujl-MsXzW1mNvNAzX8AtszhFmIXjzOVXbgZ6-VwchJmmeHrwn607_F3y2fpQ12o6MZSzP6X-K4JstMXxMXnhmMYSYc5SAeIoo0MCFErtM_5t8R1tFwqdFGoi3UtQWNm7TqFIPFJe3qxyEQNg-KrSoZIgoi6o33ziuk3rxy4OelbxdeQ-4IvMKjlowJD5JeedCUX3xAnvevWvjacqDzmSg4bN7-YgvhrRsqbQEmkwzC7GYhTp4yLYT6aczV4MXd1hcVP_NwcqKDqbaRbraB5x_KK_M5n8JVHGxLgvrxzfE9fYmW6GfPzFCpv1jSLdB2HdEJGz5Of7WrqHr1_MsCd9bHJGOx28IZrd5FOonTenZH7LavC_WErsF3lNI36As97InKqOjKuXl_Cjt8y3Iiz-1diazzN10UiewZI0MylbMseONPlCqclvvcLBKahN1j1Vb3XZmGO3OKJE6bwXZa30CbhkJJz5mcNZhKG2mOOzqCGBmncWlcXbIgmxnauYhc1FGTAPkHtex5-x3kIvVmojnHz3rqmnDgpyXQBGXjS1NDT5HhBudpHZJPGvSCkHkPvI_QsbLwBxwHVpDEQ-qru4GRannyzJ-IaPnx2uTuewP73WygJ8GzVtJVd5N-bqERYE2N3T0mlxL0uUIPU9asR5DqWQ-ho7uhpWbKmZX59naNqj59NJsJmQYoQqXGDzNckiCZtLXToL9OIVFw0Dfi180jy3k03fPDRXUlpFATdfXeXsswp_Lq8QHdwAITdJ5_seVcBusRwYQCo30Nt4x8sZfvvvo5uDF9OrUEM4nFKqjdeYH5ujpNz1IUOsvRtPjF7Rzq7mnCNse3Z5ebhmxG1Ym2D75bPpMe1R3OS6GZOnWkMyOJjpkv2kwIxgFZI7i3GI4yeMd5chs6spi0kaYm_O-w2XD4n3ZLL")}${escapeHtml(nameA)}${__xT("3FDkUSlT")}${escapeHtml(nameB)}${__xT("0FR0dqtGcuSYtT3LeZrLgmjzcDnBJK4nqUNjKj0S06LEVztZjLEMJ3P1_amcudDFLGr15jA-he9ZyVkwastPsD0GNAr2P5RfoFXP7Q15HhIZzbLWwEVHhkQP8UR-zpdwgrLel5w9eNzhQ5_VgxIXjh9GkJ1pi3w71PptOayxNPAsgPneTB9wkDqPVN-DfP2Si33QSaXWUvtOvqbbHQGm9nhajoLnCzaDOvTKbP4P5jCiPVJjLH8_gfKL5T569h6qqNdUrtHGMnpmg01_jiPxnKd5sKE8aghLsWG8d9e6561FuuaA9y4j8TizviKFgYvSKsRcA0Fk1MUlNHXZYdFI04DuMSbucHvL6QsLNhjXsncCqot-ysw7x6hmIXMR4FAmeOocq2o5o44Swh0HVDYBNmvUYLmZ408jD1tzZKWbHFMBdzXaXC-pKBpTSxwYle0OgySkblV96-HPrr_iuu-T29QyzVyD5aM_w0JBufWOW0KWSyMSAg2z6T9B9AEVgJOdVTgkRXEEKMr-M04Ku0XWduodBg1G9BwL6_6l19zQRggovqa9CYx0tP46hsw26jKAU2Pfo7-HiOvZ8Yp-UdRgoxSit9a__9dqBsAuNOZI21YTEqYkO2qM9xNTGNH51NpITaUf15ptGjlN4CIvQ4pekO4uOCIh3uooijm9IlrkiiI7J4bvadMPC9Is5V2WtkvPfCv2Ob2Date8CXuZYYACSfcn9GTNC4dI_QpvFgrkpNSbnIr6hBjSpzV1cEp-S7beePOjhNtkiKn-3JuAjLDM0ja8X6tFhUBtkVwWKvv1C4Am8uvfONpOie7hCfhZ6O7gHKbLqJrBbG_xKcjQ0dW1rZ-WL6O3AiuMk8qSXHgf4h7Hc_Nv9faRFUsPMwO_3VrtH-ZCqHYyqIJp0wWzxPzGkIPfPsdSDKDJ29nHGcITT8xEB17oweugJSNpoP45I6qja61aNPcLUo51PPpaSsjBR0f-hpH9rQU4LmGR2eHcD0Wii1xL0wDl2bOteqhEOTBLGDIOF5i2VwfB4GeoMPJMXqkbRGW-ADoWwlExcYYaXbJHH0OPVY4wvRvaKUpIzcsIWOVKhSurJQFHpc7ovSEWi4eOWltOEOe0imZVMxSAE1NRPw92ZI2KRnoj2tK2KuKcsI5ukiiGuh48EjwRW0oYRiFOku5pKVv_tCiq4tE6YxuPQ1UHF4BAEQNYHKdfFp-hlcKESxnn6BHXjzOpTYL7NQT4s3zf8bJSzZ59gYd2hOgIfQJ5Jc7UdvdEQDdSbOAIaTyWHZsxn-xps2kTP3WmMuKCC8L9hn3f83x1dht6y25fGp53tJ-pvUvsR60paRRZbD8mrrhnrMzdmu2TZNkyZ6A7ZkKW8lozNDPtrLveMNiCaMcFDbpEX2bfMEqP1DaqfVBGUgY9J4l1r4q9cd8o3CGlbg8OBAOyD2NgCmHP9lcWBL7C6kmex7aJZrZsn3ha_R5TZJubcPOpHYeqW0YplDiZ8kNQA7BYSfq9Rm6HXmZCJvxd3rmn3cnO7PqaZ0KsxHVoXRgffBVAGNd5gminqvyLl7wxDgXfP87YjU1dYQrABVYPkcijEypHx0VnFN1T7zaYAQu2j2sfRGvfjHYkadUFyGEqdBT4LBuIarYdJplWG0q9PooLsrUAb9malpZdtuzm90d0BzqpEXqLNndo0DbJfftktuKoWR2yiBeSAMLy7lefKJjPGgV5rmlWTrJYin39fxeLiPb-K42zcfC1Zc9ac8abuDoNSWcGxg-sPKwJzf0vzykYnh9SzqnUOkk9nwUTFdx6KBLQrypKNTQ73CKjTHY5x597pTNpXsneb240qo2hhoI5iFr5giuYrCzf9FZJDYLvcXzILqcS4ucFFxsM8K_EqPY-ZadyN-iROnknCw8XEe1g1zFxvXt6OoZd4YfPeUKqEUt6efc4Pe69BrmciBwAWz0MyZregky45RNtmOzNDuC8dH_tF-wPaxck0xYy1PvJjIZSVD_RbLy9YFXExgurkte6NqooZTepjM-VdX2g9HzjYFuXuLUxUXpKU4Pnt6KY-1r-B6Am")}${onlyBList.length})</div>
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
