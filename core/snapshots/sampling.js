import { getOpenai } from "../../platform/openai.js?v=1.2.0";
import { GroupManager } from "../groups/manager.js?v=1.2.0";
const SAMPLING_KEYS = [
    'temp_openai', 'top_p_openai', 'top_k_openai', 'min_p_openai', 'top_a_openai',
    'repetition_penalty_openai', 'freq_pen_openai', 'pres_pen_openai'
];
const ADDITIONAL_KEYS = ['custom_include_body', 'custom_exclude_body', 'custom_include_headers'];
export const SamplingParamsHelper = {
    async read() {
        const openai = await getOpenai();
        const s = openai?.oai_settings || GroupManager._getOpenaiSettings();
        if (!s)
            return null;
        const sampling = {};
        SAMPLING_KEYS.forEach(k => { sampling[k] = s[k]; });
        const additional = {};
        ADDITIONAL_KEYS.forEach(k => { additional[k] = s[k] ?? ''; });
        return { sampling, additional };
    },
    async apply(sampling, additional) {
        const openai = await getOpenai();
        const s = openai?.oai_settings || GroupManager._getOpenaiSettings();
        if (!s)
            return;
        for (const [keys, values] of [[SAMPLING_KEYS, sampling], [ADDITIONAL_KEYS, additional]]) {
            if (!values)
                continue;
            for (const key of keys) {
                const value = values[key];
                if (value == null)
                    continue;
                s[key] = value;
                const el = document.getElementById(key);
                if (!el)
                    continue;
                el.value = value;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
        SillyTavern.getContext().saveSettingsDebounced();
    }
};
