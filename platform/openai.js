import { T as __xT } from "../textTable.js?v=1.2.0";
let _openaiModule = null;
let _openaiPending = null;
export async function getOpenai() {
    if (_openaiModule)
        return _openaiModule;
    return _openaiPending ??= import("../../../../openai.js")
        .then(module => (_openaiModule = module))
        .catch(error => { console.warn('[Zero] OpenAI module unavailable:', error); return null; })
        .finally(() => { _openaiPending = null; });
}
export function preloadOpenai() {
    getOpenai().catch(() => { });
}
export const StreamManager = {
    isStreamEnabled() {
        const toggle = document.getElementById('stream_toggle');
        if (toggle) {
            return !!toggle.checked;
        }
        const textgen = document.getElementById('streaming_textgenerationwebui');
        if (textgen && textgen.offsetParent !== null)
            return !!textgen.checked;
        const kobold = document.getElementById('streaming_kobold');
        if (kobold && kobold.offsetParent !== null)
            return !!kobold.checked;
        const novel = document.getElementById('streaming_novel');
        if (novel && novel.offsetParent !== null)
            return !!novel.checked;
        try {
            const ctx = SillyTavern.getContext();
            if (ctx.oai_settings && typeof ctx.oai_settings.stream_openai === 'boolean') {
                return ctx.oai_settings.stream_openai;
            }
        }
        catch (e) { }
        return false;
    },
    async setStreamEnabled(enable, showToast = true) {
        const targetState = (typeof enable === 'boolean') ? enable : !this.isStreamEnabled();
        const toggle = document.getElementById('stream_toggle');
        if (toggle) {
            toggle.checked = targetState;
            toggle.dispatchEvent(new Event('change', { bubbles: true }));
            toggle.dispatchEvent(new Event('input', { bubbles: true }));
            if (typeof $ !== 'undefined') {
                $(toggle).trigger('change');
            }
        }
        else {
            try {
                const openai = await getOpenai();
                if (openai && openai.oai_settings) {
                    openai.oai_settings.stream_openai = targetState;
                }
            }
            catch (e) { }
        }
        ['#streaming_textgenerationwebui', '#streaming_kobold', '#streaming_novel'].forEach(sel => {
            const el = document.querySelector(sel);
            if (el) {
                el.checked = targetState;
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('input', { bubbles: true }));
                if (typeof $ !== 'undefined') {
                    $(el).trigger('change');
                }
            }
        });
        try {
            const ctx = SillyTavern.getContext();
            if (typeof ctx.saveSettingsDebounced === 'function') {
                ctx.saveSettingsDebounced();
            }
        }
        catch (e) { }
        if (showToast && typeof toastr !== 'undefined') {
            if (targetState) {
                toastr.success(__xT("pVACBNVMrDV68IFkZlqVQBSyhp8mkr2d1B8KoGQ5UJxfG5pIcv-t4XaEnQr"));
            }
            else {
                toastr.info(__xT("OqBKdTaB0mTl3dA9gimjpsAgiAPfn9Kl7Wi8mre5nd8xb7gkwsP28H_8MtFHuz"));
            }
        }
        return targetState;
    }
};
function getPromptManager() {
    if (_openaiModule?.promptManager)
        return _openaiModule.promptManager;
    if (window.promptManager)
        return window.promptManager;
    if (window.openai?.promptManager)
        return window.openai.promptManager;
    const ctx = window.SillyTavern?.getContext?.();
    if (ctx?.promptManager)
        return ctx.promptManager;
    if (ctx?.getOpenaiModule?.()?.promptManager)
        return ctx.getOpenaiModule().promptManager;
    return null;
}
export { getPromptManager, _openaiModule };
