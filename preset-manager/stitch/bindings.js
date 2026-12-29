import { T as __xT } from "../../textTable.js?v=1.2.0";
import { syncBoundRegexOnPromptToggle } from "../../core/regex/sync.js?v=1.2.0";
function bindingStep(name, toggles = null) {
    return [__xT("YAH154UrnHUmcvQZ"), failed => !failed.length && syncBoundRegexOnPromptToggle(toggles, name)];
}
export { bindingStep };
