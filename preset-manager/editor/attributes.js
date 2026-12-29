import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { showBindRegexModal } from "../regex/bindings.js?v=1.2.0";
function compactEditor(editor, preset, prompt, presetName) {
    const get = id => editor.querySelector('#' + id);
    const el = (tag, cls, label) => {
        const node = document.createElement(tag);
        if (cls)
            node.className = cls;
        if (label)
            node.textContent = label;
        return node;
    };
    const field = (label, input) => {
        const item = el('div', 'qe-field');
        const title = el('label', '', label);
        title.htmlFor = input.id;
        item.append(title, input);
        return item;
    };
    editor.classList.add('qe-compact');
    const header = get('zero-quick-editor-header'), name = get('edit-prompt-name'), group = get('edit-prompt-group');
    const close = el('button', '', __xT("Qn3"));
    close.type = 'button';
    close.id = 'close-quick-editor';
    close.setAttribute('aria-label', __xT("rRFqj0"));
    const body = el('div', 'qe-body'), dock = editor.querySelector('.zero-find-dock');
    const roles = get('edit-prompt-role'), position = get('edit-prompt-position'), depth = get('edit-prompt-depth');
    const params = get('editor-params-container'), toggle = get('toggle-editor-params');
    const state = editor.querySelector('.pc-edit-state');
    const phrases = get('quick-phrases-section'), vars = get('editor-vars-section');
    const actions = el('div', 'qe-tools'), grid = el('div', 'qe-grid');
    const save = get('save-quick-edit'), fav = get('fav-quick-edit'), binding = get('edit-prompt-bind-regex-btn');
    const textarea = get('quick-edit-content');
    const cancel = el('button', '', __xT("kFmLF0")), footer = el('footer', 'qe-footer');
    cancel.type = 'button';
    cancel.onclick = () => close.click();
    save.textContent = __xT("66cm9K");
    save.title = __xT("VHst3FTu5B5oTK");
    footer.append(cancel, fav, save);
    body.append(field(__xT("-uyl-0"), name));
    header.replaceChildren(el('h2', '', __xT("hS6r2eHyF9x")), close);
    const content = el('label', 'qe-content-label', __xT("BSM2h0"));
    content.htmlFor = textarea.id;
    textarea.rows = 6;
    dock.prepend(content);
    body.append(dock, grid, actions);
    for (const [control, labels] of [[roles, [__xT("8boWtz"), __xT("E3SKpz"), __xT("CuWrpz")]], [position, [__xT("83vU9K"), __xT("6AqU9K")]]]) {
        Array.from(control.options).forEach((o, i) => { o.textContent = labels[i] || o.textContent; });
    }
    const regex = el('select');
    regex.id = 'qe-binding';
    const scripts = getPresetRegexScripts(preset);
    const initial = Array.isArray(prompt.bound_regex_ids) ? prompt.bound_regex_ids.slice() : [];
    let selected = initial.slice();
    function paint() {
        regex.replaceChildren(new Option(__xT("Myyzjss1"), 'none'));
        scripts.forEach((s, i) => regex.add(new Option(s.scriptName || s.id || __xT("AnUllQJc9YjYv2"), String(i))));
        const index = scripts.findIndex(s => String(s.id || s.scriptName) === String(selected[0]));
        if (selected.length > 1 || selected.length && index < 0) {
            regex.add(new Option(selected.length > 1 ? __xT("IT8rZ1XUkZz") + selected.length + __xT("Wi0uhK") : __xT("nhejYItf_H6dznkY"), 'keep'));
            regex.value = 'keep';
        }
        else
            regex.value = selected.length ? String(index) : 'none';
        regex.add(new Option(__xT("7mnaVPAKjX7ntvd48s2"), 'multi'));
        binding.querySelector('span').textContent = __xT("nT7OQ8oRP3UbjMCtdxw8hK") + selected.length + ')';
    }
    function multi() {
        paint();
        return showBindRegexModal({ ...prompt, bound_regex_ids: selected }, presetName, ids => {
            selected = ids.slice();
            paint();
            regex.dispatchEvent(new Event('input', { bubbles: true }));
        }, { draft: true });
    }
    regex.onchange = () => {
        const value = regex.value;
        if (value === 'multi')
            return multi();
        if (value === 'keep')
            return;
        const script = scripts[Number(value)];
        selected = script ? [script.id || script.scriptName] : [];
        paint();
    };
    paint();
    const depthBox = get('edit-depth-container');
    depthBox.className = 'qe-field';
    depthBox.querySelector('label').textContent = __xT("JAjxlqHBbVW");
    depthBox.querySelector('label').htmlFor = depth.id;
    depth.min = '0';
    grid.append(field(__xT("A93_Iz"), roles), field(__xT("k_GT_ep5Jfj"), regex), field(__xT("JAjxlQIqN91"), position), depthBox);
    params.firstElementChild.prepend(field(__xT("w3RiUpgl1DW"), group));
    if (state) {
        const origin = state.querySelector('small');
        if (origin) {
            origin.className = 'qe-origin';
            origin.title = origin.textContent;
            body.append(origin);
        }
        actions.append(state);
    }
    for (const [trigger, text] of [[toggle, __xT("cAgT_zQ4Avz")], [get('toggle-phrases'), __xT("JaAqDYItFAr")], [get('toggle-editor-vars'), __xT("66FtTnPlMvj")]]) {
        trigger.textContent = text;
        trigger.setAttribute('role', 'button');
        trigger.tabIndex = 0;
        trigger.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            trigger.click();
        } };
        actions.append(trigger);
    }
    body.append(params, phrases, vars);
    editor.replaceChildren(header, body, footer);
    return { multi, bindings: () => selected.slice(), changed: () => JSON.stringify(initial) !== JSON.stringify(selected) };
}
export { compactEditor };
