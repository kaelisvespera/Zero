import { T as __xT } from "../../textTable.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { commitView } from "../editor/commit.js?v=1.2.0";
let writing = false;
export async function writeRules(pm, name, update) {
    if (writing)
        throw Error(__xT("ujkyfAg4EvZCQDU9uPkFr0"));
    writing = true;
    try {
        const view = readView(pm, name);
        const previous = structuredClone(view.draft.target);
        update(view.draft.target);
        await commitView(view, previous);
    }
    finally {
        writing = false;
    }
}
