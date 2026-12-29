import { T as __xT } from "../../textTable.js?v=1.2.0";
import { empty, groupHeading } from "./controls.js?v=1.2.0";
const mountRows = new WeakMap();
function renderGroups(list, visible, item, group, state) {
    if (!visible.length) {
        list.innerHTML = empty(__xT("zo615rLF1p0sj-QQlv_-AuJ7jqsj_2"));
        return;
    }
    if (!state.grouped) {
        list.innerHTML = visible.map(item).join('');
        return;
    }
    const groups = new Map();
    for (const i of visible) {
        const name = group(i);
        if (!groups.has(name))
            groups.set(name, []);
        groups.get(name).push(i);
    }
    const sections = document.createDocumentFragment();
    for (const [name, entries] of groups) {
        const fold = document.createElement('details');
        fold.className = 'mg-group z8-fold';
        fold.innerHTML = groupHeading(name, entries.length + __xT("Wi0UJ2"));
        const mount = () => fold.insertAdjacentHTML('beforeend', entries.map(item).join(''));
        if (state.expanded.has(name)) {
            fold.open = true;
            mount();
        }
        else
            mountRows.set(fold, mount);
        sections.append(fold);
    }
    list.replaceChildren(sections);
}
function groupTools(state, draw, list) {
    state.expanded ??= new Set();
    list.addEventListener('toggle', e => {
        if (!e.target.matches('.z8-fold'))
            return;
        const fold = e.target, name = fold.querySelector('.mg-group-name').textContent;
        if (fold.open) {
            state.expanded.add(name);
            mountRows.get(fold)?.();
            mountRows.delete(fold);
        }
        else
            state.expanded.delete(name);
    }, true);
    const toggle = [label(), () => { state.grouped = !state.grouped; toggle[0] = label(); draw(); }];
    function label() { return state.grouped ? __xT("cm8JDm65r91j2K") : __xT("cmnrNdLRr91j2K"); }
    function all(open) {
        if (!state.grouped)
            toggle[1]();
        for (const group of list.querySelectorAll('.z8-fold'))
            group.open = open;
    }
    return [toggle, [__xT("Y6s_TKd4I41"), () => all(true)], [__xT("Y6s_TZ4Tp4c"), () => all(false)]];
}
export { renderGroups, groupTools };
