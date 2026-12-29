import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
export async function showInjectVariableModal(promptOrName, presetName = '', onSaveCallback = null) {
    let prompt = typeof promptOrName === 'object' ? promptOrName : null;
    let pm = null;
    try {
        pm = SillyTavern.getContext().getPresetManager('openai');
    }
    catch (e) { }
    if (!pm) {
        toastr.error(__xT("ONp_n_XripXV03EDbmW8g0"));
        return;
    }
    if (!presetName) {
        presetName = pm.getSelectedPresetName() || '';
    }
    const presetObj = pm.getCompletionPresetByName(presetName);
    if (!presetObj) {
        toastr.error(`${__xT("yTOTr6CzjXXyhY3s")}${presetName}${__xT("ar3")}`);
        return;
    }
    if (!prompt && typeof promptOrName === 'string') {
        prompt = presetObj.prompts.find(p => p.identifier === promptOrName || p.name === promptOrName);
    }
    if (!prompt) {
        toastr.error(__xT("ryNDLUN05C6odqTZfmjnIsJGpYn1L8VhdD_ED-dMIJj"));
        return;
    }
    const rawName = prompt.name || prompt.identifier || 'var_1';
    let defaultVar = rawName.trim()
        .replace(/\s+/g, '_')
        .replace(/[^\w\u4e00-\u9fa5_-]/g, '')
        .toLowerCase();
    if (!defaultVar)
        defaultVar = 'var_1';
    const modalId = 'zero-inject-var-modal';
    $(`#${modalId}`).remove();
    const originalContent = prompt.content || '';
    const modalHtml = `
        <div id="${modalId}${__xT("SCYLtzWwgdDBmchJ8_0Bn9b431v-M_5kZn9fiuntvmGewcTdWbBGf2ol0gfZZTSQzZv9uLp4wrI8EcvKIZW-jrZEzb3jDQxV4SGwPsnZcX3X-UilL6yfASzmtc0r_uhcpOUSKseYyI9rYWLPnnvzGVeukh6tsU-kNkS8LE1_drWeDKR8VY9R8fSsgZ5XqlxJXDi9Iwl8xg4prRLtHYb7wv9qV2-zwqM_TKXyfDUfyPU4hXuLlFZBNAlM_TZpcKQfOikRmYV0AYYtIvYtoWvNzldTD4X6f11aNrO89BN8GtMV4GgzjXM2z-_3Cwsz8KmuF-c1iqEeTZ-SJwzRqicGF834DTaXcpEtNL7Qn9k12gc4MZjkNOG4IRuolxvsqNNnZcaEhToC_MCPUkcgKbbU4vxVkcEGEf0-Q-MQMab2Z-j2j7wzcsPvcvi9c49WxyzTmniSmJRpB16S9dFSELRygsUBqwhkWHQ1osSVzm_tYSC_aF38cKMploY3dq23Rvf6yyR_sTP_ebmT2SLQU-FhQiFP6C-Xi_zh8LnKUqvh0ofevrJu1BZK9ms3mhtY9pCKhPRk0LfVpTqv5-p27JQhXHIxIF31Fc3LjmZEfWFhBPsW2yb29hhIvxs4-v84VB4C0-q8BHukRgjVSnG7b_v7VuC4ge262sKVmtWGxtGs9G3zz2W3Vje-hN_GR6JY-SD-uJCCymS-ZvumtBowQCkB2cYTS_NK9yhy5kHxHAPrDOtePzaKIjVqc1r1ouv7h1-xWSKrsze3tBXuPCP_XowpzG0fED3qM6D1sColREoKf-GtFJZX0WdMWNZBg0HCSQiQLadimeskWeXs-akEl29rQoAaRDNAUVAoA7U0wNHBBy8Jf0tsZhrtITVTLsDFcmTrXMDOHU8IYmoaFUqffOBX02mfKhYlKCJ9ISDaAAW4wn7nVYl04g6YWeBSTf8s7JGnMjmrclRU4_OUcR_JVT1J4KGseNShUds-fPk-o0uHrCAOJMbYTZXS6c9K5ynrrxVilmsBSJK2jOTvqkjcuJBW0vskPi2EFqYSwek8jcYH5vr8ztc6iFlyf3luHWvZNJVEAF7J-2BHv2iUrmPeLC_ggi02vlJVGpSWowfzK2okWQcVUyybMqG8QpGFTfPycibhdRQ7OmHwIXRKV7ZwqP7jZDk6dIwpFkabvR0HwqCR4ybzM19Hgv_ivd-A2RgZNFJ3eKUdTZ6TOQsejH_EBcTuAPNm4ZGz0CTiL85LHHqJRP2zYp-drzRDR4vAj0HCb0w-5CseVUPUgm3hYiNU9lsM8E8YT9qF8Wc3mtQ9tanexfRrXkxvFimNaKokoc8WKSqna8rePWinfxa8douCSmrN4ERNFIVSFlK7aoFRY0lXz_H1dQDTGzuMf-JK7NoKj1OsMTBmzFZnHvA6CXSN2-T8NA0O_VUEhbhnrvomgluKExA9DpxrkcO8X24-V6C6xW9OCVvwSa_6wSne2-afg6H6dwPROjLkB9k9upFufjipaeaopdqKgyxg43Le4LZ7Fss-HagQ6wzy8gFAe9e3HOM_ClggOUNiQN3aXY9Q9C-ge99DAUbBbA99ZQEPxMMBjiVVCsRbyKe1EKSWYuXZDdP2bG7weCy3GFl9V4CbqtsXClvkMGkls9w1EDGB7kGzbApjegHBiJxoFdeSj2hshqfcwYnQIN5AGcRSyKzXLvHoeE0anCdD60RkhOcFb0Y_yk5vJH2FJaZyLBaZ7Vj8lJwT047kEOTv-P0TpV_-tslzoDiantmrtECrMRfkv0RdJuxw5h0gWOeILTDqTqt8zsI54f_aNgQf4jH8b-41dXLvffgjVSBbeczaKSJLTMUgStMTC1EPNuwAhujoqMt3KxmljjP-wwzA6j171IWHfKroA1EgodSpXyD5sAnmWTLubTtfjsIhjtovXBjywFHGk0vXUNKtiuyAn_BGmFW-1ydE3qRU1qi3seL3dI9Q4aWpeZA_9KjYO4VXP4DnJZQ7pIJGugCFJxnZJ6w8TrCMKZdTLqlHUZv63fmE2OpGEqkGTnJAqQx0LR8Xc1m_a3KXnTv2PriBQ3hkDSkTQzpSFrggHeXejrNGb6kueXzUmxLwHvex6r7R19Au_Fn1VI69BxRuODRU57muyUZoXKUdREPZ8bNNY4DTdrxn0gC3vSJkXa0hQp8tiN62LXXMBJlOtAQNBuQUYHqcwmqcHZFZMgGiaCtqLwr5XkFnchTECF6LvwEM9KaxgvOIe7e4n--p2CDoc5pSizZMnm-DTcgnSo9JCavOLFtWLdZgvzsljeTItzMPEYTFFjrrO5G3gzuPcnSTLHVhhpUnVE5q0qDE2yDqx1kbGYYyhnDYq0c7JQJpCXSFXmPWzN1jZulbJvZPgyUIlW2e5Mdro29dirMTQDg-FMaG6nNxNOYQum87lo69mlLRBrGUdgKPvE3a91PvoEjwqZFnAMBX14U-qR-8Ugou-9LyNqtSQIGe-M9KFEC4TjCnhafwk057pGvX6MawkaD3-FHYdTvFP8VXlERfw2_QS56iHQPusT4C4DL-MIzvprdd2eBRPpwaBfJp8TpFt0Am5qsBfk1AVOP97Mv39YTxi0RLoXA7n1sX53n7EXKYK6ndHir86AtlkpOW7b-6QoXX850l5H2kDxFEmP5GBWcpjqhxSZWd-JsmdqG14Dh_7AWuHG-laE3HEtHGpSs7gpDVV83W9aus8XDsvwsgbAabvIV_tAa0PTxHXp7yxuXkWKGVOzR5V2x5WzeNQ2MXCCjrZahRqzfENgtKjHhgdkTgQn44jWOEVkZ8XoqnV4UyHKa-YJH3c6qHnqqSDUqC03A3TTGnIUiXRtPD1839lFnt6lr3xHfuji2tGOPr_ENy6tcJqvMx9xZfwGCVR04UCH3iPCxYG10XadtTiR3QQEgB2LxSUcbbD8ECF0SU3aL95O0fdUCJC42_I8m1gsRBhKO9f2K3UNIMS3Bbti6NnzAMg-2vCi6yjXeQrqGm_cM71jBWEp1Cv_UUXjQU0YhVqz047dLZ9U5k9YLBKlHIMomdFFE2DKTI9jUODFsWZq61NjnDcf2x8rCx0-IkzKgWeSpsLqx6CqPymt4ZSig_3TLNjEYgSVY89s3LBc-JVrZi7GpfJjzDq2lu9WFdeGVYr-SJHHN4kh3gI0ZqfjN6HfkYjwrLRQthZrDFQX0B3w9_w4lDBejlojRmYua0ZheR9Gx7WVJIQ-bdd6MkQkxIaj8yCG5aPaNzh9p9YuDj2H1NCW3hUyf5wat9AwMfr58kNRqUBncyea9xwuf_xK1AgfnXg5MdGAeKGj2UX2bGe0XC4ctGIlaifdU1jPJNC_x7oKMWppzXW83VdB2eL8igXc398gXJHsmHEcO3w2iDHj1DTJz8EhEmfsOmftJON3YmMzEXX8p-DKC4V8gvaW3S1ty4HXwTR_8jD3G50TZErH9NHh4C0M2xFgpqbp4gduRUva91KK0Ybw3omQnxK4hBcMcXvWaSjavF4PEeP2cxA_bJo8TDqwxzCHNWrHDP1bfb5X9mERDKAoe-t8ctzq4rYE_TsRnk-nwd6sQ0kpxZjvHkYA7ZLFH8Uhd4Ur9FIqPzptOz9NUIM0VXDmKVFUT0XsdalehCZYolzl-PN3H1_1IavFn-1y-OX12MNEsP5sd8byCMaxhqOBMUdLjfLcbGCmKslWn-wr823zCk06tHn-QSWRXQjwnIrbjqdPfN95HmlOPCOMQsF4xH7YZiisbU1G0WqaSi-vg_S917BNo9RtZzkMB7aFneUmdrYV2KF6h93t0XdbCATXaoOvtm06fpn7LSRnhgUzrCYPOak1qHSrAlfzRW2Qkht51pwnxfhgmWENo7x3MTDXhY0YeznNV-5xfm_d0VOqKZFqmSqHCLsQn03HxedS1f5s4p2Rohrq2dXco-bgaYnQBoJXqSUqwIjBy1ROhlOVOCAuCSRN4fEV1TgZN5AFK5sDUkUnbwxK")}${escapeHtml(prompt.name || prompt.identifier)}${__xT("Er5WItRxDWhtcjYrShai96Tsn3TJkCrNP_UBhhNBS_B9YSO4_8xhurNQBQGPwFhlLMW4ZbdDiglPlz4y6MrBhsZfBLQRLQ9-H7CYYYzAM92QLPtldtVlsfwZYbw0438HXFKEG62--nkQ-9yi38XkPvzUr9hpLXJKJRjcrbfbYxvbhADk6EWnp1hyXBuJz3wISAxgvjLFLH_uFG8WCUwJvqmccAxNh89r8fvmgY1LbjkLuj19BvnmgmKUr6uEPK0-3SaCkxnwdwLCNpGR65LdyKzhkTZ8N0-SzINbQ38lykc9XI259b8jawMHicWXthyjc2cmw3JlgYl3Q8MZ7HnUUxokXD3PmAhTq9cagUW76zp2hPUkBCQWr941A1MivfafVIgQZSJJ2cVRWa-lG1w7M3plKmtG7J831Rjzf2C0IKVxcultQlSlrpcCtsUDRlKCGHyEgPS-xp-PV5r0xT7a-_E_pHMzQhSHK6VTHh0-YBuqEwTAhq_LZz1xe3v3bpc-WD6bzOlVNdAJ7jTpE3kaRc5qjioGIFils4r5m3_08IdG_z8SK4Yjd43LNHTD4-rnog3xESpSpq_s31_NE7Q1czAl2whyMdl8m5c18Sn6lsIXufF8RfTyhfe32-hClENW1ipcXy7iB2BVfkPCs5uI5IEy7EQaHjJm5L1c_JUiODDXuuwb9szqOIJMaiiE4QR5C_eyeziPYTowuVwLpxxkzJDtW01H_-CBxWvC9rU3OZCStyXMoT9Ck757MYcMSuU9I5J3ErFYmnPl5Od437cSfPRN7zRcoiAWkpFaNJ1AYstLKRX-A4nS_L9DmYnFpcxUfWs1-8zgYsdQhzpjCXPuQWesXQkf0J_5rgN9KcOdazubdK8yVehwotxzhPEI6seDiEo8jHdnbgM8f0It8a4UwQtLA3yydOiqjnHr7neP4r18Fh0dXRpGyflwv5x4aZzUzPSAqdAoCxEJ9qrGkmMxCDfJQOICR6LpisrcISWBa4mfpKqV_s2F6j1H0yuNRZeCbQkdyO6HmavgCjytiWqX9PlDcUoRbm4wRhEoFtIxYhPDi-X08z76CDkGCuxE832KE7MqTWdDpASAZEYCg40gj3f32W0fk_RJxJvbx1j38mmOmTt-ppzoaeqQOr6-OZ71uVm66Z3JoHzyRZ4hEx9CvF7gEquuJRjEoDkrEwp1JTgdBi8W5EsyOdEgjiwWUHasp5FZnUfEAtra6XERGCKdJbesjrg33x1b_SrNUb5enephImcYKjniv-4LLW0QHKyp4nuou9GAkLPR1knJ4NGffAYm-lCzdukoyi2PyW4ILi8ifC4C9vmXnhpgM_Yju3Ur-qVMyXUGURwo6Jin939wt7VBA7swd04rbwZNymjtJQdk9SqZvJPeiHBYOCO1QRQIlPYcj3XpXsRdfykwqAk_AhWkdar9Pe9Lk1XMcjHLKhMvMt5ueOT4StP_CpZZ9FIRGWFCrf9fSsCZiFJTxmZAlQYoJQ1HUS6nPzp9_LEhH9RM3YqswADfg8KhR5pP0olBZawR93ZFZ0R3UKxeAeQM5WJILqxXlZo6CMnLwMDC5CiGCJcTWsIj2TVCoP1Y8qkmUHEKKJ-Odv5QDEVtGPWEGZOX0gLwZhqA08DbeBP4_GYMZ6-4vhtxpo_szG6r3RX7IbPmcsfiDJVECrV8GibBOudF6nuZkBeJX3sAjTRuxFnxqtRj61Xq9AgoPDzn-1z5bqhOlngOjZbrF2s05lTuQFcWAY0BrbitlIDE-J8zkokcktSsbMhXznJfaSB6KtRS_oGvcwIdKre-OHrXWDahdaG4jnqNwmOpALZhbv1n7YlpxxWYsCn66albr0DEPqYV9tRKxfq3WQWPQxnsXO_AWRF2QP0KshrGpxtL08ZTGLzXx3IKSjqQWvNd9VqyeOSVp5BwS-409CPU3jGR169uLG1W_eevJUCmJhZiDw5k1EKdpHjy3I4j_x_L1D_MC-9kre2zWpIWQUmWAWqODwgV_4YFehPFj1S2W_G7E9-88WX6V01C8LKF1ufswLn9qTuy3oh8o5xg2IUM5i5Omsd4johsxp__VeBszxnm60Utc5g8lYud5zPZhLo0eQS6yKb0FOp6ZluP4Fel28aZb8AUkLBxSxHMA68RWkSYkh7zQ5ePKJ6M4c_mMQi35dtwN47wOyD1Pv4SqIwHwW4PAfH5bxOp2-ZE8fPEkbfVSmBUDB-IgJJazkJVnOm5--5CS2t7arAmMdfuzukgFJr737egsuPigLSQHs1C7sNMkU885uHcohIm93M-AwkbX0Y9k9M57pgcuakiFxhspE4Mzz2KGMqp4iSqmw8qpdmluKUmqJ6ZkejVhEhGZ_52Oih0UDSIxWR_PFfZMrUpfqQNm3by1KxM16UCRVeM9OdkJKaig0MpRP_QVFvw9NV7rJbMmM2dgE_D4stFvD3K-OzX0ZfaH1w8dXjBbdjU29W4K_S7y2HiVFUICT8C5QN-0DO4__sRmpZaKS8C7xGMGpWvr479ZF4gyTLNtn_c5WFgq5-_FJ2669Khb4wTNss1AgDQehXf5b1v_xZW4wI5EOqpgHtyXoRqcYB3v9T9j84Yr6i-dj3aVggF4ZcjVZoa3B_3Nb18f8kfM2tdtijpIHSgOANDIzzH0VUANwTHcVgZyKuGQmwx9AtM_tqh19qkrBrWfKQKv4J9EPKL8U_1lH7mMQGgMsZqsMOHS5PweYov7zmjeX65SOyaXSidwunPcUBa0cMp3DX5NrnYbfTkNshqN-t2CQilLWkZtBl1T3oF_VlLXApg8D6T3dMaxuwh8txd5PI4znRbFG_RzRjPjx4xUrQweiCwPPoi-81e14xvvrhM54FBRr1uF8XfiQG4tilABA3qkO4UcuoBSC6tAPaJBWQo1j1wdaYeUYqN3_4hpl1ohXxzs36RuGPtVtuReqmFNXWZJFHxAu3Qkzc_yj6BhXd0_bL6DP_DBtImCL5JfMvBMHsNsgHXwGlRJxg97OtDKkxK0tB70G8MTkBOCwlCrGljP56Wbn1touO3y9Qtio4TEVznFmQk9eM2zMUf_eXmle6dnFDsSEcPoqzRXtnfBwgu8oi4woQbBSAnpuEIn5HCCQuPBxxw3tDXRYyU-K15W_7waF1lBnLUfbMR1rL1Dz-bvNeFclytKwFITXda9PAxTjA5pmOK1qS1t2voF8xBFJPqJNyCZX-woe_d28pSPtSpcQG_5cqG6vpGc_nSKHwHHUyL4Awy5BHU9BTekkB5i-wCw82LfghST2CG2aiFMMMPKc5rlbi-8tcI7iawvooZdFtbYh7FNf9OYt0cM0c5JavWG_hn-eGg5MEnXHDrzkp3AjZesxsJv5E7UtDTj_8P1vQGCtUEZDGIliuteIwAQpzOB9IMMT0Vk_qOHfHjq5IUX_qIK-h22Ss0uKQS-wxbjINkRWjwaOTV7TfV5ASD4iM2l6NyByH5CZ0ZMnyQwhOqgyLNGnAM7xuMbLQNhFuip-_xsqkamTHW-7UUNnN9IVrSL4JHb_uPKkAZ5vG0XDi1_GMzibWR6oW5eDQj3eZjtgY1I1AsuxiWAzI1bZR4ygxCXozs20TruacLyAWXVY-YsydjJlfIxwKHXU81cNy2B91pW-IK7iiz0JwFUopRncFgDxPm_HWPBol5kV0V1IJsWp28_HXRJoD6dAmQCb9tOrCc48hD3CLeK82KXieOyhNzoEnCn7sCJ0avRkstZ9m3yBXdflfLtJN8yQMp3sGEuZ19DGyxbBXnuCniIdCzRhZU0fMz6BDSk3jj9AdN4T5eiqPDwPHRkIweGbibVCP7uivayPaNSLdFEA365PgbcT13DdP-1JkmFuouOD1A4sOu9hOQLKrBb0MC1PUqH5DFwGMkp--LNnogL2WpU3QQDzbf_t5NePr1SlfH8y4Kk6yqA2")}${escapeHtml(defaultVar)}${__xT("jyMD7v9n_KgnoDzLkts7tj1b0Y2oNOxX6XjkXq7OrULH83G0lguIwA8ztZ2i4oyorWujhGT8xzCyxQ03MB_BiZJTrObH_DHr5_ZFLSNkNsQk90SWxE487IzgDWu8ixFerWtlKmsjTG5WJ11b7eSlAdk8wc7kpuI3sZlfnDgI8BI1GHlOTyDBbzVuidv7kzWm4aDJ8YLV-2FmzJcAYhIGdhdbvGUq7a2rgZpwP_ObokDOAWtDpLwbdnI5ASy_r9NXuipqlhCBdAs0A0cpUx5HVLlizb2RR_EmrN2WMLiEcv-qfVpHEWYSdY4JEAuYVySxcUwflDTrQhW6w-6INwwKabLewa5vTJlu-WofC6Kj1qYYMFE8xdm6HDKKlBUPTWx7WQkDiy0EVVEXoHXMlK4Ua3uCQseAppnLGt0BGgl8Co60_vL9BS2_8P8qNUTstN0G9WZZIKBzkQ7dzKiudB4P336wgmgbZR6lEtf2dK9Il0qE2FHzhKV43LFf8_sv4lF4O9ZgL-Q_J_0Z3z7cwVnDKwm13lyJglBPK-uPwSeBs2-q127ZKnBXQCFempW6l0Mx7MH7px3nqruNVjTc1lhhSCcRqIrQw_aFTlHTMxdL4gZonjzteSb36YNoQNbF2A9IHQB4Oduph0t_8oIAKafoEmqmP5fXCZut0Bnn97fNPNQfIMmpvYqzDVpFWavOcKflBDXHm4iWg2DXrEpyUAzGVSyxwmkpM7MhOiKJDTHHsl-vv6E1B2dLF1KxJJKAB8gx9aaEyRJun_9x6yayxBxrxwLAlFWTGEXPRrLTWNUiJhlMih4QAD1j0ICm3g7VNWGyaao-DOAesVpc_9uPz1Je0eTNuNfX29dTxGpopeD2u6_Gdk803Zy61aDaiWUISdKigODzUHDmOI8ZByOjbRsd_atsiGfqbAw4rpx0oCNBhSfQLSV-BCgXtuUy8UDqmIMKt1lcymIH_fn1dhCYfZ897m-RHWyPPlGQlI1b-fOM68pscoarAEssGG79IWv3_1rZhuWeyED0Ofe4xYVwcBkQtbOoaqFd1uFiXjSYazOXUx3yHrQCC67D9tVMx-bGd_GbmetK91ybf1HGV7NkCQg7h2BOCWYB_i54mu9vnUva-GujmI8lcSsDXYgDGWeXJHhANTIph4V0QOnpxdNYKwfa1a_pdAGNFCSBmw3SiVXXSXUCKUCY5mDvqNZScqg4_RJyUbeTl1asiJ6shwt5x3Cppz2U9CRFSaevTyzK00WTcWbr_p_sWMRYd-1n55kYH8TpUUaNOcWMlxGNiuJYESFyagJliw4EUEtHhKub9IHoLCHc5SsbKLYxrts8um3Fj-7pN_RGHzpBBue2jgsfxacFLTpPGNlrIPLH8pOxUdtKSIAHsjlaXP6RcuXtWLxFTfg_ToLjVkXwIEYKbmeK4vCuk9uZbqmB5r0XSTOItxce71SVSVbHsRvBRs9vjdUVUHFUqBQvMNbdOwYmE3oHIG10KBBVOEGmGU4F_P94wTDEoADis4M8DLyRgrrLdJcDBhz2eb1UG6dDQVHiJzqwovUAjqFnE1tg-6vok31szVqZ3vxm0FEl9Etoi3x1n-yolZnF4Xm8gANM_XnBmBEAWMzXAqwrWehhWQtlQ2vYClyYzR-IlKjwlpGQOISyqC1guyl4aHncniMo6QnzybtS5ktDlbkSo2x2FLNzLR6d1ltHWy7x9eqw9qRmChi2df_WNARO59K4MwVE2byQZGpFim1mczj8sfOLSaOZKd_A7B3SJ27ehRgk9gi1oTOA1izY2acz_cHrJPcS2Kq8FVWfI2BAChm4PU4yKgwBNUqRQCvMvzlvIiu1EQthnVtQ02D7-NznciCf28m-MQz5_ARHjT5-x3sgSkhE4Hi_mcanOsx0jwAvrrEaKOhAPcwzaGJjpHI0lBZPooCWzcgK6LicFzHztqxPENT9jsfWfjUJmo-C7OofqhCJonIlRSMdK7fTI4_nc5cx3GYL69fOsK5iYvnHBaAu8Adh3ybjLb8hnpJFoOH33ZutzLTP-7D_W0Z3wSCpvocKlRVtXUWKmdNJ5drYAl8FvCs5GSAijcbGC7IVPaIcVBzfG8J_7LpVbVTjHeNRWTAdkb73rWGjLMMLuPppwvZZTuY20gRy5VmjZDd31-mFOYwtUF-GpnIA9tZ_XJ02Y4SWNOPo9KBU-ISqn-zd8AbA8Qiai7TpYeZTDM5hEGXetaPskfDkQhT8kTqffTgbboMYUwmzLKLmYjX1LmBAlN45zPwWmhrxmOo267XHnmGp9DZ3cqorV5Sar0Un0c5bv0GoMToN8wRWmJOMHf3GaTqBkecmLXIgiQN_Qn5mb5PPrCrlBMrih0ha9-I8SoILY54DjTRq6Qf2RGkEGwBk34YkkmIkp_PqwF6ihkOKHzgMBHwuwtz9QMGoQ8kvmChClgAdu6yCt2NZIMWIRy7c3ryl0L4QjPc-WDP8h9_ZT4h3y1Si2iuYSlxSLyVIbxZ_hJGHq_LGHdAselVrags__yYsHhcgmQc4OkoZGA5D9JIzOBAiGImZsUAyEWIP2pSWNBG2G9uzxi-WTR5JUpCA0lXKQMfE3y63Zq0E0CxNMiA4qt3B3MfXPX18CD89clmSKrXRg9_MlCbXuMLNckzjgWWXBWhfusZ_Gv9Qs5ZRMk4SOS6LQOkv-6bEEXryTnAVgYzEzUztU1OR5h6dP6n-BPz5nVqk8ggzL6TowkRYa9k4pQ5x_U26N_64oWRDk89ZcJ-B49PNkcpLDDZeDgMnhKhtqKw-hUH-dzW50EkatNAA4tXwutbIySIUwFx0vhAb0KKuEi1fK-7kpX1MMqRMyvSkq_u8fIjEAHgnRG5hIYpSLPB1r00Do6f3ugQqX-kT0KSSxCXsDeM-XRuP4Wti2Etf9boXRsJ2GGNxs0a8GwHa6gvKcOwlAcnNhLdLDMWtgFut_QtAPl_oEIo9bkU3kQ0efYfYsV6DTDFjREMHYI08MLpeic3eX3Ic")}${escapeHtml(defaultVar)}${__xT("JqPiwmSf8dHYTf4NlDHSgd2EFiCeUH3OK2C8mCbtgcbqPHKh5EJAN7xfYL5HUANlYYndOJJSVjaQ933u5PlMrmAHYhJfaHJSb2o1R-VpGpUYOp3O4XrDXM9oCgfl8eieyOsqiEz5IMdgkGTtnAfLqQ8VgB-2gE9-ER-ydeKhIkDXaqtGn6w1KrIOBII9F9i6aMv5HHsQqa6XW3V-fUpknI7vty5GOVoR3d1DSBM29kCpgW07StCmTBcNT7yB-AiU-tJpRhWw1rQB_VK-PGKC3WAU04UQv5UmNWL8nFJ3ir9wlo2UHqXoGieSoXUE2pPcrxuEax_ZGwhYMLb3XSRNkdiUtt2wsB9CMs1UMVg7jAUSDCMolXHnn2435OuopHKrPHlBfzxXU4Xf7zHGKYJIZ4dGOqgFPsTrjrkh9MDrLMVM6ONppKi512jnjX_Bju9GobfrSwwT8EtUt8RRBRocMw7AHzsX6pnak04p9TSJ2Fu5trxNsfJY3ErBdduE3hZqQJ2zB6d3C9KhnLdcgzJOZ3rwaiZx8t0VANgBPAbc_QW-r56UIo5DkNvAHGjbPwxtaFI0zToafTF6884eKAtt0MMfEYgu-9qnASg5UgODcNQaJJ88gpC2tMzbrR6BAiWf9fuJCyM75FFH1p3DvnGXBJeWZjLTO1CfsVogCEI1TkQz8isOWzX2almB_d2yzEGNNebBOct6uLjvDk4k9YgeXJEUFx97Ap0Mplx1PqOUL1pPUce36MSOFQRKWP78cahR6xj-CefXgKuxDZjHvFbx8RBdQlogjEahvKcUWca4MaveChOaFSbgi51WmI9donSuriCqNXCieCMKPuodSnC3ncysIwrGZyMozbx_po6Yw32pUX0W7dFaafYtC82op-AC5bRwEP3U21jA2zzh5PBuFnYDE5YpwM2QkSCGFx5ABpfkjxaLTKnWbYtB_z50svaAUBXTbzBmRWj6LCE1B0a1l9PtrtHhQZEJMh0KTL2Kp1NxBYPq7I8jtcPK7BX7479-FuBOP4639eoIQv5dZLOQf1nFO0ZAwqfKlGoRW24xllmCgncio-ovdLPWmjLy824nchyL0STP5NRDeO8BdLeXUFaKbhqGp_mvCDfU7iZOWhk3R3jb2I683JuuYbtYTgJ-HaRAaEDy_l9PdLXU3AyQHDadtNkWYU8tNX3XefbjWMNCzsHbLVub-P9Z6P8etBmb2BqhBsycrVfucViNoBwlj0oCKse0IwXZtXPvPvg1EFmpHt27UwOg10VACcZj9TTaUyoJ0wLPO04jDo6v6pW0Dn3IAt-0OR44iooZ4EqmnPWsZw-n6FjrYQS5RH7MRs5y3gaynSnbNs8q_EkxUKX-p4ojJyr-uHAVVfEvB33lZoSZZrAeDz4EJsn6YPwDqQW65Lq0SO2yCCnE7fXfHWqwXLvcoCLuCPLJfcRhN2g4FVV_G9UMHO9JlN_d82hxW5FHJVIfwJTLD-qQMHaTtn26Maq2D8eDSsnr4ka1D66y6NbNHcCWdyAW-_BLVmGzlCPOcR0B5Bvg8YZjdiEKUgvrsF7GK9HEh4uQgFJS3oEyQiHHlWo3Azrbf-alSnJ2GLPObtmThGMBPk087zeemLRYBkifgnZ2k7ozDuvTq9fxQKrZQCx-6neZ0UuY-Om9wu1V_LLVEzL3Z3vxQ-22pvcDeoYcXhqsM9-xOIETo-vxXYsDDdaZxWGwWuy77IFx7JyDb_CnPf9dvB1v4eLSr4ZvQve8hqhfGL_zAis9GdfNRkw2-vluO3W8ht6Fa9x98Dg31Q6q7pk6ZvjdaBG0pHx6ypg9CKOPSU5w3lY5wSw4k72Hrs6gPwesPGDW37PMu2avl0pBTAq8ZcAuszvvp7D34RkB45U6TcCnA3M9xWfLdBlQrwX2BXzZF6eL2vqJWV4_1q3GhavCNXMySIc26isyhiiGaeZZRoXnLCFgf1r6d4SU8FyAJ1ahhISo9_Sabtxiz2xAVVzIGXHxgotAvQZWPv8O0CaWWbX4j0E0Sw-0IaQKIXg-f8OHrpe7kuoJgFi1jEo3eg5f2d61jIxrTVGLymyyN_-oFl_qPwv1bcHXmF7_bWqwSjO77Yci3RHZIz-98sJFVW1N2ii3UHOtKYVslA_qev_cB24eW2v5rgM8VxHyNl3W3HwFB8zbZK9d0bKQLaW7VixL3lu4fqOF6esx2JlKf_FRkp-5obPAJum_6fYsSvq1Pk-ny6GAqvQBiUqkp09SzXu7eVTy-7iKDRTl4jdM4xnj6H1wxC-Q_6c6_gVh4ROLCWsA7BNOMTISQhMJZ4vRNMDMdkmxHAfqcc9bfJU_S0fpv3Tow-s5p3RX_fNBTqt-nM5Er8iTVuCpu9709SuJFLnOtGExrKMn11OKhHxYT0-GnZkXIBNvTtQIaaNEfuHgwP-LwWsC9L7bjnPLiie7DNKcQlckNXXyjCUoxNSPPgpb70IDakrgHGLNBZM_YIxcUNDGs2LBiNaqUoHOJrgf3REtR3msDLvw8gUBH0GMxxZEyQVjrgNVFKL-Bo_EdOx2VTWX10y1vRZJdehq1UpVuoLYyF7Zv0flaXq5ysTWISmFfYAfBfOwmE8cA4bZFaOCpe2V5w9v-bL25TasYVcGZY1LD47BXfxBXF1VnpJcAFE6Ons-fXW8okB7zbze-9hYUz9okJE8dQbI6vqXII0INAi9UHGYPvsS-sDDjdXRowNdVjaftOHU9KiYn_5sCFU89FFlyNNQPPCq9V4cojR3Yw6ukGgQpJb-kUfQyzp5ueuwt-cL32aDNMeyA0vPFG6Glcsg6jKks_8_wYz0USQFdXdJcNavCaWCLD7vchnhtO06APLG4D36aW_zF_X08mpaNTkOk3eoO4LfY00Bj5goghCThjvDzii_BUy8vFNRnNwQs-nh-Dqiz3QR2vG08BMB6bFY4OxBBwvvkR4Y1WxQJ-dUy3hnvdnRmsVt9fGZncnXetYy221VhMxjXjUqPwlD3zOhp0oITzljv9xkhUVPN8uLkz8e7fVmFeMpZ1eyXfFsc-b8UNuzJkGv8DMC1OYlMlR2uQaBao5Eh2FJ-9p0L9L33WYhIXcIyDWHw9cmHJp9rD4Fa3DTVcsRaChFo-sHulALXq9996IO3VCXm_H5hpAiFe-vYp6eBZ0")}${localStorage.getItem('zero_enable_global_vars') === 'true' ? __xT("mW3GYzlXeHOWzOwFaYeK_6k1OwSZWzQm-pTYCWgl0MsFQHqSdoFad17BvsJPhNaGNza8M0_SZ7wq4dUbcpmOrXwVPUAlTOMQI4oYXksvn_oZDywlgoihnDZJIv2ZyMRHW7tWE-pHu4zAr8xgCCfcFVFbAp0qiR5iCM1WPhoYvoGif0-COTchXVSXpXHLZ15IllOrkgM0G_Qsy1--rPjKjzsv2suc-NzumGCzCaphfvDCVxuSOwcy2ctFSq9y9cEC1xCW6NKnnBztLXodBytRJefy3HYO179jOv6Uld8kuQRqaQevRasPVZBkb5PuZPu9pzMhH0wfu8wD2YmLlutV9PWv9Shm-WfAbzWWZFDnns8KD06F0i9OlhY74cQeX1qj66owVba0W-OG9wU2VTgrEAsM-RF6nGmZjcDNK6XQ8rqy5GFo8jrZIa6sVsZGj34M4SNwabp4I9ruRE8rAWcM-BeQzZ0AFxUrJGO7Nnwi87Xiq3HW_mRKTICb_8sGx3BDhdU4tUGl8SF0zICKr2oTvZZ9ndY4SkXmgRlCwD1ITE_h-zu_WQDVD8WwHoST2NjrsRrWr4jVsBn4BKroV9HjWA3DVD3BgP1pp-7q5pFcCzsZwYL4DX8HHR7oqRcQQWf0hmlHNJamUazDZ14L1IZShTD0CoGb3VaEbwwujoHeG4dQxsddsbBQjnB2oZMxNotNDrHVQAFLvIiiDDWxeU88EIcC0M7J1vcJaqgjlohlLI8f8dfk7lkvUk5XoL4flHGl1cpRLnEAGAlnyDR4WW0V8uxao1Dr_eqU6rNPb6Nx-XWsY3bXq7QZPzxt2vKYKc1Qz-Cr6JfkoEnO9SgsF3aZvti7sUnNcyFNjIKpH0zcV4fjt77T3UAMtOwP42t4QDJsOlIPwhDsbyWKHceNKDiooxNXCUXMFUCCh-elUh8y3GQ8pp2qxPDY8ESRdlSHWilKeuET-d0iUarmbE19bohlBqEcyWiHmtRYy0Usc_N9WiNfSh1kIwgtAHz_u-n2KGfvd1zJYNUcPeq2IWj6MZe3WxJg8HEr5PywfqjlVrozEfk380") : ''}${__xT("CpACEgCP4mQ3ErMNF-vjJ6oHNIp5EOUul6ly4WTdT1vcbM7529xx7GYd5E9CZ9wOB7mTPfvawb1WkHJJ7lOPaksoK9y_bGZ5vRmVHSc3VDI2Yn8TgkB2s8LAA0V2HNjlCEbbQ3G1a4AoPlBvQ-rcdm5GBJvP0f6bp4cSM-N1krS1V86RuoYFV8GfLFY4cbqJ3EJnGQZRwW1OngN8bHWqU8-NgKoR4mlchaRCDLp8z3FgPZFaEnPejN7AS2sH7VH_CcGZkEAf7PGF4DvWc-wmxhq_P-FV7gees7PUCXWEWbtbje1X2YzC1cBXP0YUjQKRvCvl0Jv3u-E8rfG3o-tw7M69BorfBxaZPRQMUuUro6JId2Nm0PaPlPPu-enNeimf_LSjF8M5DTYi21vsxiBXAgcwPwXypvnM0J1QIJbTq0mIa40Tk2ivJpbOrOf65o3aKdpAQgCMvivls3GkDhRAYlQKH6WnxU3G1zOYbVa2UPxP8X7S1OhIFI3GyZLimz0ctK7ZDHPTaS1Kcke4fMtdym_hvdKyrGmcx49uzZrAO_nnNEvKctBHXt9rYJsj3_PsH5YUpSDyAloilQyc3taM9Sm_PGI5J0xVFbzR7pot71ptNhHNSMc7Ke30KGuNN6Wl0G6oRobDaMWhYU2CHwRP32PdNuTIG0D4ySEoyz-Ewa4Bdqm2_gpk-Xyt01qhBYeoHiSsT0E9FMm0dEj3PWnTfj2IG2_Kfv1PGLWI8Hmghpd5DFRPQyLjw2Is8t47nbmlVI_bY-NOhPxs_D2s9HGGzzQIShJMiSDNpfqWABshbtzG8H7Yin2uk5wpQJuWd8SGjliXuLJS1a1QMa7x9DlGoxS7guXBT9370ZsRKahXiEUC0TkSroTHmv_i2ql8pht17bOdXbldyloLpaFURVREskPlDgHJxCIfyJQh5wbzbDw3aHQlxnul1oPwTx3NJhq4701g57vbOa9H2oIFwZurJhMqca2YhXKrdWyJEw7q_Hd2jFhL2fE25JWh9XD94SVzMboLR23dETQw17OPMOnMNancDPpX1bV9OTUseXXaJ8Q6jeLMAK7AvjS4Fg9AbNZr1-TNhlswkJc1qvKl5WMAjHbdkjdVIKDo8RTSlIcPkq8OJmtcuYB8cKfy8gwEiUpLpB1ByhSgybbb3DxRao4q6llhrL3WeB7tTLKFazfFsTwm7dhJSoYXMgLHUj-bXhDmd-cjo7YYpMVcyjp303DimVwsCbw5hUFiJkRBoJBfL5PN1DJRQQr6LZyUJc1zj36WeUKOgzimJywJ1NbZyePqsalzOUP2fGX14BukvhLbLvtCH87Snn4KZ_oLvjoXQgZ4mKpIiAGrn4a7SOlzx65WAeVOp7-rzZOOYqHk5_d9gmc9b7tLub8ZRDtXhh8qa4wpqV1caSs_jqu8hGbBrAnsfJ2mkHHeisAI4-S3wUHTURYIBQo5dckpy3-GB5Z_2deKvJgj7NqPMtwUxqAetm0YK_M6NWHzT7CONulGwpnts-83yZx3qhnteNgsTj-5AgLYwJPrU_vwm-e0vwTEd0k5iz0yrK6C1kWYHy1DGZTrBz7BxzpevljdInRLu-XT2p2b_kZ4J7b8j0l1A6zBUfMt8nTgLL1ev9_rbmeOPlibDLZlkGR2N30errl9_Yl7LrmVlIi9n26cqIUBTQY4_V54-7Z1H_86en1-Sye_yu6U9esq2wqrto8VELiE7WMNLy1rfWVywMI7x0takgr8MwMU_hiSHZgwE6_o3Nm5-tFBiVh9nmh1mOdJYs1OxcIj06H6rwdI0YPDDIcLH3ZZoT37fyCUs-EnJqXy34e-m1WQlxze__7uO3e515JKOkSqmp-CcabLrk4aD-SfSDNkVfaV2L6b2H6rqTf5y7b7OeCVziggh2FNwlKZuIOBhpE0En-29lH4l0BH34ob470JRgPzg8_WCho7T04ykRntIODlO1gRlpGNQCh2PE08smUF65seMX1DtZvqM5bnzw6eir4KJrmoRs9fT7qi7WryfgfiZYqLeFYPcWkCcvfH1s0uSO7rH7h4W08B5KtWmklti1tyCm0wNMquAlglmgnAcXRBvFvxnezECbrAsu9cdOENUBnGS1YA_hYc6QGaSLeSCMmTSZEqlHCMKi2Hop3dhKaS7IZOswtqwh8ivUdf33fix3YXv_PwIpfueUJZod5xQDoi7WvEj7Wzu_FFplWU7sIeKk8M_8Oo2mbQl8K61jUvTa5LX8njkNmXSnq7_l36lnN_D-NUNP2qr8PCTJ-_zxITbc-F-9Ic0PaVxPnWk3n3NvL_0cdRmMMy-qaAAwti755dSVoS91Z2RjRDaLIbdEYdzdc8oiYtyleIjTAWgWoKaZBMR563cMJydr5S1kRPImU3RWmSNA-ESWNqe8A4As9AA-JUsKHtLnqYQP3YVu9eH0oIqtBrNdSptZltI84xtKvnVaprbYcenk--q8ZP25rreQtDYtaHCpsOADtTgQV_sNJivvGdgV4bMXVpq3tjD367Y8uwz-ti85zzyPMQNnYuJSRittj4OmMaYhjriQ1psYAit93XnzQbFNJ84oBrCozCteK0fQj2CeQhjNtItXg27-609UVC7OPZmETPDqRXXEsLq3Vai-to3fDx_PyhP4srfj2K54LLHIEGuRsDZ78-GboUNfEmDY3xPuOo-aD9q9S5SE-3RK1vb-scsD9dfhVmYDa-2_RO1OtpiQZsEIiqHxbL03GeF73Zt4APhpfjtTMoFsTQpRvkUcIV7dGglcZu2U7WnsDG0k34_N5iHIjbYtH4EZehIUwjileMKYYt5zYWEedPmaiZpzEtKSexyzLVJTapPyLa3UO8q8ZEkvrjVcBBTm5eQgAZNV-q5sU6PB4Db3E19xV1CyCjJ6lVVfTJP9zPorXazJbs074kmXswwU81A_n-x7LpbqFktzDcaf-o_cL7BLWnLP9jfzJGEAtgI077_WtNrIdqJgLmz95SUPaa-3VmbEYsEpQ1vwV5FrXUxlvJaohqpjMBULySWLSW5rELRA0NEzyzQRvQbEWPmsOlKRIhlydiYnvTmxPFC4CA9k36rdb1sEI_9HnR2JVt-k6du5W7Z2QR9KdDQi5ebXjaGOPtk-SJ7H68bgbQ9ugEiQsp_uZ6NdhPBcZojpTVEJSemkeR0zSinoEmMGsDI0j0gSqQm9nzsNPVu43SHKlfLwHma5pxnRBw5y-IjDRltJu2BvdxuU6N1JW-DtreX9dOaSSGZ4qQyEvIyccu3JZu8FTwXK97yJgc7K5VEuRUWZKQ8NFvjjnMPRt9Se8tJ5317_AU2EziHb6xQBkEqwbsf7d30QXP_oWleEZQrUxAKa0YxI3YnEwgjBxqcz3MlBJCgGyFeeHWWUDD9rPlKXnxt0NUQoD03cfpxevO59On5nNEj4Y0W0kh6Cp_3nwrzlenAMVsnm76x2UfnBliwWzxA3YloSWJ5N8WKCu20VeaTsTib2dy2JUuBiaLdSI_T9qQSfI_tSNfdtDJ352GliHrh-FcsM9LQpBcdQFFGFcZxkNvcqsA8y_EDBgCkN0wJZhQYnpwPeOuwZRksx9Lp4gmrb6UEAZhvJYgVY1svB_bS7n5BW3qmbLjUxmv1SXpzh8mmRE-152ZDj9OpD--0s_Yv3mC4OWL0u3scIVSLkkYAz0IfGiMpTOQ4_jRrMKIdDiZsJPAlG3tFW5cVvxuQjHWv_LKbm62w6LkRqsYn846xMri8tFt3gfmaCL8qBsFd-Q7zV6x-LJ-lCpj7NCj5nR1-RSTdfXiLvdmTMfzHeeux8QnsEYcjGF3xmQ8mCLqS7VvEzhTwmmZ0vWEhNXEYwiRLh7mCsyByL1x8x4kpf7AicwD1L1ibHw92TWtqDZR8M9Jv5wR6T9ddC3kCJ23CvYdzDNkVFW3uHTdzg42F63JHDiTRMOdt0DwwtNDCxLDIBQDpkiHEsNZ9gu8gTpVxzmEfe_r8fJaRqiO7GfnwTI3PGQyDONzduOAmhux3Lt6wb8lIFkOIpyXIFTXN1sNNt1tCaag2RyKMPHqkdQpDo3esRqlYvx3p1ni_wg-DQadM7ci3tVjS7gTaDBo3ZVBtzccRRMtBhzya9d6y7sGKxEwLU_QY7VsubJ594DKdbrGgQPBOyeDUOsKxJrWK2hU-O5qgnAKiNQQSeu80WOYvvTaXchSL-UnuAMN2E9Cedp1-oddTIJVAriwdTJ93Pvj8PudzTwjExJ1GnWBSB5JDOwgKV6p7eA1j-2HcbTDuPbO1dM7wMQdSBnVWQvb7dPcYLvf4NBTx_2n21yiwCaTd1osHnmqP3_w7qHNxeKzW8CtKsmKCLnG5dIFf27uEZRd899BGIkWYDHO8rY2XLsCTweeJJ6JePTu2AnbgwVAMKg9_0pEBSymgdB2DovwH_PdNBAPagCNKK8YZCnj6OQKyOXaL3xXkDOlSeP65hBmUOqatYVCi2QNWStm9pgnZF_XKX1ssb0T1TEHGN9_EP72rI-3PjgWqhJnlVduxU3iMkC4Pt2FV-VvD2CtyuC7nwH8FIzdZfZL0kWvW7C-o0g8suE6bBqqgAhyMwiqQaSS9UQv9L21Hp6OXmeZ4mzkFAKu221qzF9anFs15W6-8EWjqDi61Y0fETsC0SC1xVYlEKijrQSYvJ7iu3Le0NJzEhzQYGL1tlWIUPpmmPXJ-oaFcVowNVndnOgejWr7jxhY_PeT6e1fEYF5wWSCHxLtBxum3ZcjNbPdvqBuiv3jr78805iPTOUn0jw_uWjJ4nALdQZ_ZrbDtlt46Gfmq0aNDjzUvAVavDU118e11yaD3LvAIJvWIa2ewrd-ZuIJkgHAo4SYfKEIqaKcl12JccP-qkhegw2cBLYbKGQWgRwRaY6fhzBf6RpVIcj2f9Oe7YVYYEAg0YekyamhXYg5PBTsoxnhWRWYzN9zC9AjMA2j-pUsJS9DMClrpOrGa1vzDdM4O93MQIAtnOeBpc3VdouAu3S63I8LWOfLZ7fwdNUFt4xUfePEvjHbmQEwg4pU-UgMH6BwYzy02oyKFWyWtvFUYaFowcV-Q-m0IHfUChhoRjgWX6ZsBxwcK9DJWHx7n_2OL8wZRjx--SPNvJ0rK0_CMBQ4e2ANpR4juCbrrZoOdmG-rfe_Rr4lufCsRKOdFpsnVAlFUmbiDFic1wM98LUWc_0TsWkgFjjduzWoCiS78_GXu5Hqk56y2-EL1lt5t-L3EnxCEoWanI1T1TVZ1z_Dmn6i3YUgDrPt-_RVs21d1Wg8HJ07Dvkbr45emfi9JvCPevQIzo97EwqmK_PnY7XgERUet-uhJZlc_EJVtzylAmQsQuCggd6zPEODw9fRWMk-jqTSIHCBj5pwhq0XOTN_zI2oaBLjftY3KxftHofPMtpqgT2xUEwtj6rYyDGgqprVBP-mFZCBMLWwNe0J9Ny_gsxnS9zrCpZHdhNnCJPiowkvdRGrLPyDMeEAbaujQGLksugyK0U11uno7LzkKW8YzWpbfNaW-N3qkyOleqd5Oj1SwN_dDKZ9AI9ZkSKUeM6Nb7KIBpCb9lhr3O6lZd_tz0vA3qN-daablrGsaxHiFwZTdXeEvvEtXfFTNS_MS8wioIODy1IYqmmGOuYA6PcgAtAfrZLUb75GONYwlNGqpdAtdwWLt0a3sWQ6yPx_6pmfPm5jAEeu94At-pI8HI3DZwYVKpJtti92paPBB5qF9ShVtpX3wfxQTqMPchnKl3FOZqPVaK_v_lFsQ9tGwPw-oESt_VHwgmGivSUW0hFDi2oC2ZnBKYYctWXrAW0Uh6beRL2zp4VDZmHSjxkkSv6slSrernWVo3IOG0Zv2IeWiBIfy7UvNLesuX7GO2W9ChV6zhju0YoGFdb-Eg2sfQvnuTrHeMoO1QlN48c0kyKPnGRNIWOShl3HSJ0OErIhZxu0B2nVatt0J4rvNwvLuMd-mjizlu4CHusauSKvgmAgOhp5W5rXdwU5dlxeS2rakKzgqkxyp81928vRKvWrXmFLBrJcd219dcb_E4B8XAuU_MTrboNT1jzP5RUccroRrM17cGAH1SQS5cBN5_0Bv8g2r_zmAXZ1siCpukQxvY7Jq5X2sPDHm7chCOxKYd8WMmoAVkPAzPkIwKjXcIS9OxXFN9GdWTgAtBVCmUYk904YypFoavLmkrCBN2MyONXhkgSnn1ik6HlT1u7pj0H7sH6qBfbiPO9Q34MEMG71aDMxEyZvS-hO91B2OdLlKwaKOhukW93_u-awFxHHkBG-sDR6AWlLynmbkZf1jv58oqU1BK88A-Gc4OPM4rx5MWH1PiLLb9d59JG-zkVFEphVBM2d0o_LwjwSObRSE2IFZ9lMLHC2Vd0qDEgBnPw3rV6OFmxkQzvFpEYSrc168FiHMsbg7y9WwTvR24Pi4GWcmrIak5oACWGCbgXz84E9qq2k9Yy5jpXtLygX5pC62b8acZO21CnnHYpIO-0DvjIBT9mVhCfVXTyuBDOVNB4JPdNbcS5eBEm53s11b2gPospZCKPRkCjmXm6U9wyu0NJd_wFJS3-aPWRUJXYU123xivZlSsjsADDme1Ts28p4_jHbvalrDDK-RF9JdgsDtzJgsGnRF01eGegjonx6z2-Kl279sIhzn5AhQbaVtwtk0hTjXf2ifE0iO5HquURoiB5fXYBM0hCRIC7-dkHSxFhs4iMhXGAwNx-fHckzjvd4t9yVsS7pCJgyfKsyycDiwEsuPWnig0q1Fy6OSC0sVXCxAEOJKs8VdAvM596rE-ILZIoMyur3-2a1zfNOSzF1XvLT3Ah-t3LjAKpH0p6O8-w4_ESrWjmJEC2EXssObBwdrDR3YFd428BNoqZJNzXgDfUAIAru0HbHduYEEtrTy0JfRdCxrUolgpXtxeEasjzW2GxSEGtqcnecNBUXXgz284O2Jb56EZ3fXuPzZz5hOthQve18-QvNIpk_AHp3_obTPQm1cIyoCDI-OjFMyyyMhldMfh9Zy13byRmCbJ6Y3Dz811ju4Awy6Z9RUKPv1bsfroTWTrWTIp63FxlwkCt_Fou77uhtyFIdQ38iKGdUAk1GAlGsqZP0vtbFtmMKP3UQruIBN7NyyC1sx69HB70vNKNEP_LBvM0K5AU7qWD6jS0cG17Y23-0GJZl2F04P7KkocDsJkjIx4eoOASK6w2AFibM997vvhy4nk7pwdcFPd1Fy-AXC2FYX-kjd3s4zZe-_uc6bah9VNrWYNTMhfN-K2_MmA4gBhmtFrV4tUp6MJPeUp4QtpSybv4lpAdHHK3mwPWDp3h4_goPm2ZUGqHMNOMNN40_EIL-pjCVP1eIjDfBY00nfA_kELVpvgx-ONkAbdb8-_u2IU0mWOKDOX-HIOwXxaJZSzX9AbhJySJbw85-9AdUVj4K4bEqJZdumhn9dPxbKNl21K4UkwMYMRHx56P6OeUVu0NxhAllutgOiKjQdZdu0CNrxatvYYs1jFYA32-5XO9QPr5kmznq4N8410WzFn08l7cqkmuuOe5NLl-B_kYNIR2E0AdANAprVGTDNIsGJMd_DwFLRy6VyTbptQwLxji8gMCuAtwTFyPPZiRmbUpTzlKzlNym7evz7TvrY_5r3DYiJanvBa-e2qQkvgRIxyEeP80xaGvqm--w3nvZzSks46BTu0v8N1oTCmL5_0ZlMp2OztujZaYURFAKXpUll-nTEwsLVa7r71NB7UUVlUUDXYmW5RecFY_b2bWlrTbEBphTNscqVggdwhXc7WlHGVCkRKMl8thFOF7olfV3alb81YQBQiU-WWL4SwzqWAuE8FwLXI590fFlvepBka0h_7b1MEzGEuztQHxJvbj3IK1dPVhHPOzoS0P8ugTmeFg1NA2CbJItxilo6wDy_4-U1dA-psFvExzJfid1mrQywUnHdH9uhAPPnCn6ZvNJxJpMVsLE9n774wxtuOpNri8UEep-WCd964FZ0n6arixIuttsuL7WZiL8WLLSPbH_6R4mbVYiJzBYvpx1H5EDmLI7IS-BaXf5w5HIQJaEKuo9q3HrdMnjTLwwtC_N5Q3YL5w-I58f1fQJ7NytAxQqg6NGB8zqCEUiaLlURCQGI3j52hfr5ISkvAgpgmZslqf-5dUe6RB3txi_aiDb-1NDqHz3_9ZsZEgqKdLYiKNMkY6IIcv-CHBgK1ayU0w6-Z2oViU8QG6DNoI4No_3w4IPYi4fG6HvvxEXYx-fdVU81K4tQ1u8ltCxLsUL3QTjhQnfAD1wzOaCT6hQW0sz0X_YRMmtmn9eRyHBHR8QfcVHL705SHmWresEPnB3Z_ta9G7BoQIjnd8NBDBz6Zf9r8Nfhy6sx_iS_WhW5t8coey9kjCbX9JV3DHt21Mq-HkJrzBDdRGqksjK10Pl6pcbX29epQpQOspaaXSDpaA9M_Z2CBkiJnrhf0jxYQhjJWvlYtPu1ShF-iCosivDLGSfrAGpTMhEE-GJp3vD6sfmzf371eX6ncOWSPsm8eTMKnvBKBJVr0m8ENj01rzf9t2hhLTrNKq-Kzsn09eUJ7rB7uSZ9UGkqC6mbBVtJ3cMGjymkVEuu3CmU4ydS0DFV8m7X2f4zcN8sfTqB8L_W86yghtaOHP944Zs41YQ3AXQz7l4bx_HcZHdmTzqp5v5vDXf5xIYCRPHTK7OPlLI_q6cPR61Jt9akPNpubU-qw0aD5GR0nEl9jgS-UQUnuD3L2B_iuDA8Uo_LEQ1r8Cp9GNNqM2OfsYonZo6jVheLXkQ94EBmYZ0OMEGsqY5eJn7cPyZSodopcLdQVjzCI0uBS6m7WAI3yPiV3-oHdPHF5OaM2zHqIHHFyfHuPv4ek52u1oJ22tkNYa_TH7zF2SS1T6L-M55gYGjnogeuLkmjqtx367GZ1XIn_3YQfIBMhgg_Tm-x8L0_yvEiSr-gGYYgcxPm0")}${escapeHtml(originalContent)}${__xT("0xzA8V-g49gY74ap8yI3XepaDPi0xzEextPADZGkfXbCwFtq07GQoU-kyKg_gesqdtEbs-xwrfLSTRkZkzNSjkYk01kjhQA869OOYm2HmLrWLax12FPS6IMzbgDcrdbzOncunQXqUQMBgIZuDteE54tHYSQ-ulKvuMu9gfxuOWqoSUg4fJy5qe6v9LPxuoBMjDCccLqpijRfZ9boNo4-ePl4WOtZjMe9SLslaong9WtcRroB96AT6P95KK86AQ36pnu8LO6a0BfQQ8PtYQMu7DJjWQT-KvvWmY2lX3UAX8Pv8VAGXbjBk3ZkIfYx68Ujp6_wNwLpzkebe9vn6oebkbplNY-6Bx0ZJT37A8GPRJ-lJuTA07_ZUkEl6sH-7NNcZtUv8ytZ0mlCNVbLxsTTLFdgTXuJbVav__K7VPQgyq8bYn4EH-savwLMVivOQcaLPIQJBtrUL3ijYJPREm-EFejlkNpK4KzYSOv-_1rHkha5Be9U639-oNWOC4wQPPTH_bIuUcJ6X-qPr2aOwbb8m53GyuvMPJ6GAMG_nQx-YY0HrbBL_-cgej33Lz6kb5BoZzbn3x-Niyt9Tda-yFdAILdvVc7-bE1WABtKgaq0tdH37Zx7Q094f3ZW-MzbUaFSJb2Nd9mb-ibzq4Mj3fWDVu0WxLBV982RbazdBHpakTyZTUPCPCf7W2eMwfphjfSf3OtOW_Q6i80ldxIYHfBzFx_946gBHjw1Wys7PFaJBB7vEjFCkQ1wWmTnNj-EDX8rPDZw94ZEhr3YcMRCOOERwuu3eTf03p1JldFY37d9eGIc3BRtYaukGd9Tgl-FMvazgmpib-gA5WgP-LfxWvhMV9NrS81osJZDtwFOHShAE_TPplMYDZTNRpA-cj7hP17IWnNZC36eZdfw9h0JBR9nzlOSK4jTutI2CaGECgmsd6_zQMv1N6ICw1ftFvXph9qOZkMSMLJBX0GxsfOwVfrXCo01SPfoiuBZQq3mW1DIXyQTKgCKcmqm4Yb9nDMMUrpLFf1OCRdHop4mMmwJiFnnd9V9P_Y8VP0iyf76UQ2eUv_7zNocitdU8E4p0cxf-lkeNZDpPEOeoCUoyAxSGuCH9nKnlnfNLYJbQo5J7PDa8-2Z4owsP899pdJL8Reuh1Xv_MddBkDsjA6AHUl-zIuJ8BkZdONdUBhYm1pPA-I1cRdUfvMPZLdwRbkGnozi_TVZqR40MFmm-znDijbfRGcGZp9aJLRr2CN03rVqbXRddIoccUcpHHTUOhRdkpHiCRGRYIeZ8PcoocfXDc98lntqqxzjWswtQXPsnlQxAZcxQqre5j4Kmon5DukOnCz7HfRcG3M515NIJOP53jzlcAj8maU-DF-HN3nkuSBtHDQ_VvLrksKFSBb0CCzZkm_c62zzqptfU1KWGJa0lZ01J493_ZqB4L1sXjbpOIob1anWJ0SV3ZVBIXPOY5xGd9YfNWdNogiFNPGxCTZF3dMr9J-16cobbubdgRXIuqTHOuIqDCDmM7A88fmU4_Si6c2roPXxKe0urvfpC9DgwW8_ypZq7rpoKTo59iTKbnhbP9cH2jEV12U7VWTw5286ilLLIr4yXO0rB_68tt4Oq2dUcJnlAxYp74Q3SX73o4tZxwTLOmF1gzcRmsgyyU4sTE3gFKJ1cCystbo5EkOKOcqsGcFSsUUOJeHaUTUtjS9M81ISQdsJNps3B5e9_OrTXNYLvoFDMeAoHIJmo3DoEJpkp79ds55ucVP77WW8uqDiAjiRu1Hrb9qxqB0uH_YS1UXuFSrPGJPzRP2Mn4dBEgWAB96J8iXQM95eipZ7gcZe7VYO60PU-kNSPL9Nh201X6nyDbIfxejz02zteZicPhQEhZZBR1tInyRqT0eRruC59nOOxIfgoWxk1G7NwOzs5ycH-aOz9UCt7rkeDMcTiQgwebZt2Gnh8kWIxRL8jVMhIGA7a8GUy7UDvjWBWw-S2GiaYIoBrOytit13db3RiI524GVgxGWYbHQIMQTybgurHipnF8mIy-BGaqRMZ5dVMvBbdgKRzVEVN4E87Bq3Ae2HRdyQrFOPNxR64fa-js8dasJsbHLae7G_3jK6_YFZu6vh-auUBthWAJ8JfbzZmHz4Flw3Z3zJSonyRZKe5Rpu6UV5cSpbuBjthos1O0aryhIus3bKW9o6657gGpYNrbcEyEtOhpAtCz6MogDSnwUYR7s2ht5Lh0c5WhUtgtscbjpDkiX-2RJcjpCNseCsPmLFYBzEb6kV65dnC1U2DbLyOi7G_wZJFfMPtJg5udtfhC8fk-52p_daVnq97Xke1-fVQ3-dSzSjdKez-Z1piHQ0HxGGpIs3_JPiNSNNrP1Dy6sLGqjtE7xLQo8stC_5lKw_PRTvlaTK69Y9qwo-P3t9g-hrNoq91MerufA3qMiBtc4jidAk7BjqJ2eqG3OsmPM8e3JZ3_oQyawCefnf6uTafBAuclCL0jPVaij61Lo9ji_c6DKHnnjMm-H7fm8TXvoi0EfSv6LHKXD74HQjbWm-IWVof6N-_lhTffHAgjoHUmvP8PGJPERRSLcMM8GyfEdVMSPu15cqnalfwuD8DiwHZy03AU9AlNwB2wq6vgUFdi87e4jTGKgzn4a_8z5FGzabHhPD4M8bL3nMC0HtaNNuHDaqExijp9wlSEZISRSb1mt-HR6dSKN7uceCYYYIwNjQohubexu1DG1YS5IDl_RAZSt5vw33mLZIYs_O_WhKXk8SffcvztOCuPJKKutvtozB1y6faMo1JJFdpzw_mV5gNASdOeZ1_6zhhTB1J1tuhx0xqxlWxZzI54XBptJAoF5K2LoV8nCQu2NhYUKMGGlGU3Sclht6ljJwWEPWVGn904CzgSKx1MUZY1QnjylIz8HRi8O8hNatz47y_AOx41-6_x98S-sAuUJgiGceXogijGu5ZS2QVbTJOBzeFMB12BLO6a9PtOUqturW7fTaiYd6881vr0YT05zA99vXKsRt1zUAUBWdPbsNSkrpdhqpWJuSsWaZVPAhY9LB8_3VkWQn4kn9TKQ4__BuNlFDslW-gTapRBISvg5FhL2UKnHA9bNbOhOvO9k8hAarjOqB3TqmgPc8fMNAihgMVFjoiVOIJJpBvfPh7vP_gv0sH5yiD8NP_jtjPodegLTgy0VFKt_F0s7WdB8CxByyksnPCooA_zHPpZ71G657BDxZxF2FqEF7GVWunBkJSAaixilrVQceAoU-xjweMjzIHyvyLpFfQmBjeupea6387YA2BW22aV_bXqFjsf0lINjiEULW_U_-oO5zpNtJKtgkHCekO4ZXNxIxK8K2gyuFWn3p95GSn48zjO6WeqTre42xbs1O9afEl8uoD0Sj_-lUuFW9d4Vt8oSQ_vG9UFYjnSRfDU6YNApPeW7aryHHg6U3jLBRmMSKgzLFVV--iSu6lmPZ4kA1EXg1rvSbeKUs9GYUtPmAgUe6y2PZ-hMGlTbsexev6h2GITSJL9ayPNx9KJCSVL5ysMZJmymNxJ2dxt6ak0XA-AQr67lXB7FOuVFDjdRRWNwTfgd4kNkDvEHvR5lcZgKs5uOySwgVE-SwR-nhvobTxrbuO8eE6zRlt6TI9S9W_lVE4LXEqrrki-2jeUG3RbAyiaa0TRSZJyljufPq7nY77d0HL2DGEthhmkxaF0OsaQfHyP6isgAyso6vENx3J2GgIjCQlFPHG3OJJjdEFUKxv4fDu8m1dfptbDk8Ui190VXu4m-gig7VDO8idtzCs6sLLS7gycPENHoEUFx0lKwI9nAJVBurNipl5ikwnwyYONJoLtHmBOp__nd-HaQffcOLU6kqUKRJHeakWz7jTj56sVxe-xV4s2c9WuD2jhtJCNU3cmFp74s3byym8J7i7kHvnfeqiof5ToI2szd5wVx4NA2YluqKYvP8OaCueNOtoTDxvfafhM76xJ6wizr783frZxomv0DZPJFpd9UB2wzF-Jnli7LzLUjH2iBuU3V7CJfIAo-yBDcieUm2McIxNo5GoBEz10RYOpSKPSCzp61zk83bUeFWrMNJc7gYwsZaMcMi7V_ZnfRyaYPqiAQt1zrJXkgHU8vfM9QdrNWWtyfqYUcdmuPZnjB2MD-Ks5vjZsQ0MkNyCDfQXhhpNT6LQQrL5lABHkysVTqTsvIq5R6cZvIRFZzRZYQSbtNKzClGmoIKCTlzpQDJRT7YH15LrcVMBQ7Ul6eCP6O6kbW7Mm0miGKZx4R0yU5FS-gPBc5Fl4YNPf62p2fNjIVVKLpSONRK22yqQnMVl0GAXq4mF_W2y8rDSgXMkCaRJ9SmE1FmdgAiF7jkhG-BfcCxN1FFA6hJTICeQn3Me3K")}`;
    $(overlayParent()).append(modalHtml);
    $(`#${modalId}`).on('click', (e) => {
        if (e.target.id === modalId) {
            $(`#${modalId}`).remove();
        }
    });
    popupChoices(document.querySelector('#zero-inject-var-modal .zero-modal-card'));
    $('#toggle-inject-settings-btn').on('click', function () {
        const $container = $('#inject-settings-container');
        const $chevron = $(this).find('.chevron');
        const isVisible = $container.is(':visible');
        if (isVisible) {
            $container.hide();
            $chevron.css('transform', 'rotate(0deg)');
        }
        else {
            $container.show();
            $chevron.css('transform', 'rotate(90deg)');
        }
    });
    const updateTypeVisibility = () => {
        const varType = $('#zero-inject-var-type-select').val();
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const isWrite = varType === 'setvar' || varType === 'setglobalvar' || varType === 'addvar' || varType === 'addglobalvar';
        $('#summary-var-name').text(varName);
        $('#summary-var-type').text(varType);
        if (isWrite) {
            $('#zero-inject-set-options').show();
            $('#zero-inject-get-options').hide();
            $('#zero-inject-var-insert-cursor-btn').hide();
        }
        else {
            $('#zero-inject-set-options').hide();
            $('#zero-inject-get-options').css('display', 'flex');
            $('#zero-inject-var-insert-cursor-btn').show();
        }
        updatePreview();
    };
    const getGeneratedContent = () => {
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const varType = $('#zero-inject-var-type-select').val();
        const currentText = $('#zero-inject-var-editor-textarea').val();
        const isWrite = varType === 'setvar' || varType === 'setglobalvar' || varType === 'addvar' || varType === 'addglobalvar';
        if (isWrite) {
            const shouldWrap = $('#zero-inject-var-wrap-check').is(':checked');
            return shouldWrap ? `{{${varType}::${varName}::${currentText}}}` : `{{${varType}::${varName}::}}\n${currentText}`;
        }
        else {
            const pos = $('input[name="zero-get-pos"]:checked').val();
            const macro = `{{${varType}::${varName}}}`;
            if (pos === 'top') {
                return `${macro}\n${currentText}`;
            }
            else if (pos === 'bottom') {
                return `${currentText}\n${macro}`;
            }
            else {
                return currentText;
            }
        }
    };
    const updatePreview = () => {
        const result = getGeneratedContent();
        $('#zero-inject-var-preview').text(result);
    };
    const doInsertAtCursor = () => {
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const varType = $('#zero-inject-var-type-select').val();
        const macro = `{{${varType}::${varName}}}`;
        const $textarea = $('#zero-inject-var-editor-textarea');
        const el = $textarea[0];
        const start = el.selectionStart !== undefined ? el.selectionStart : el.value.length;
        const end = el.selectionEnd !== undefined ? el.selectionEnd : el.value.length;
        const val = el.value;
        const newVal = val.slice(0, start) + macro + val.slice(end);
        $textarea.val(newVal);
        el.focus();
        el.setSelectionRange(start + macro.length, start + macro.length);
        updatePreview();
    };
    updateTypeVisibility();
    $('#zero-inject-var-type-select').on('change', updateTypeVisibility);
    $('#zero-inject-var-name-input, #zero-inject-var-wrap-check, input[name="zero-get-pos"]').on('input change', updatePreview);
    $('#zero-inject-var-editor-textarea').on('input', updatePreview);
    $('#zero-inject-var-insert-cursor-btn').on('click', doInsertAtCursor);
    $('#close-inject-var-modal, #cancel-inject-var-btn').on('click', () => {
        $(`#${modalId}`).remove();
    });
    $('#confirm-inject-var-btn').on('click', async function () {
        const varName = $('#zero-inject-var-name-input').val().trim();
        if (!varName) {
            toastr.warning(__xT("VntNFEJ_FJNNpmALja-UjdDj3Lh"));
            return;
        }
        const varType = $('#zero-inject-var-type-select').val();
        let newContent = '';
        if (varType === 'getvar' || varType === 'getglobalvar') {
            const pos = $('input[name="zero-get-pos"]:checked').val();
            if (pos === 'cursor') {
                const currentText = $('#zero-inject-var-editor-textarea').val();
                const macro = `{{${varType}::${varName}}}`;
                if (!currentText.includes(macro)) {
                    doInsertAtCursor();
                }
                newContent = $('#zero-inject-var-editor-textarea').val();
            }
            else {
                newContent = getGeneratedContent();
            }
        }
        else {
            newContent = getGeneratedContent();
        }
        const { HistoryManager, PresetManager } = await import("../../qr-snapshot/state.js?v=1.2.0");
        HistoryManager.record();
        prompt.content = newContent;
        const pId = prompt.identifier;
        const pName = prompt.name;
        if (presetObj && Array.isArray(presetObj.prompts)) {
            let targetPrompt = pId ? presetObj.prompts.find(p => p.identifier === pId) : null;
            if (!targetPrompt && pName) {
                targetPrompt = presetObj.prompts.find(p => p.name === pName);
            }
            if (targetPrompt) {
                targetPrompt.content = newContent;
            }
        }
        try {
            const openai = await import("../../../../../openai.js");
            const promptManager = openai?.promptManager;
            if (promptManager) {
                const stPrompt = (typeof promptManager.getPromptById === 'function' && promptManager.getPromptById(pId)) ||
                    (Array.isArray(promptManager.prompts) && promptManager.prompts.find(x => x.identifier === pId || x.name === pName));
                if (stPrompt) {
                    stPrompt.content = newContent;
                }
                promptManager.saveServiceSettings?.();
                if (typeof promptManager.renderDebounced === 'function') {
                    promptManager.renderDebounced();
                }
                else {
                    promptManager.render?.();
                }
            }
        }
        catch (e) {
            console.warn('[Zero] Failed to sync to promptManager:', e);
        }
        const isActive = pm.getSelectedPresetName() === presetName;
        await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
        let freshPreset = null;
        if (PresetManager) {
            PresetManager.invalidate?.();
            freshPreset = await PresetManager.load?.();
        }
        $(`#${modalId}`).remove();
        toastr.success(`${__xT("uIlg1pKDUehmhHHhAM2")}${prompt.name || prompt.identifier}${__xT("Y7LOLy8GMP1itfb8")}${varName}`);
        window.dispatchEvent(new CustomEvent('zero-content-updated'));
        if (typeof onSaveCallback === 'function') {
            onSaveCallback(freshPreset);
        }
    });
}
