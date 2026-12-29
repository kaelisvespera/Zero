import { compareRules } from "./compare.js?v=1.2.0";
import { editRules } from "./editor.js?v=1.2.0";
import { editorList, field, input, contains } from "../../shared/ui/editor-list.js?v=1.2.0";
export function regexPage(page) {
    const name = page.pick('regex');
    if (page.state.comparing && page.names.length > 1)
        return compareRules(page, name);
    return editRules(page, name, { editorList, field, input, contains });
}
