import { T as __xT } from "../textTable.js?v=1.1.25";
import { popupChoices } from "./migration-picker.js?v=1.1.25";
import { overlayParent } from "./layers.js?v=1.1.25";
export function replaceWorker() {
    self.onmessage = ({ data: { pattern, replacement, sample } }) => {
        try {
            const parts = pattern.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            const re = parts ? new RegExp(parts[1], parts[2]) : new RegExp(pattern, 'g');
            const matches = sample.match(re);
            self.postMessage({ text: sample.replace(re, replacement).slice(0, 20000), count: matches ? (re.global ? matches.length : 1) : 0 });
        }
        catch (e) {
            self.postMessage(e.message);
        }
    };
}
export function testRule(rule, save, host = null, presetName = '', tools = null) {
    const root = document.createElement('div');
    root.id = host ? 'pc-regex-work' : 'zero-regex-lab';
    root.className = host ? 'pc-inline-rule' : 'zero-pc-overlay';
    root.innerHTML = __xT("PZHBmn7Ly6iakRVbN9x2aeq6neQ6JpQJiZAzj1iL5Z0QMOxEnKxMugt173L6utD5mELHs5OYV1Vj9b78HFaU5Nu9c3VonYBK_sTQvCVNyZeJRncldNAL3auuUOaBLtmHnNvCg3fxSiy5--wgeTTQ6hUBji57OXUrMMduEktSYNwG1mJ6IWAeDBMvAO2Y4duRqxNnFBJK3ZedOKACvLiPsS2_hVNLPhP-97RZUyYvTFqnkVoY9bOeOJZMWhCf0h159W8Sy6-P0BDmUH7Zuk02AL1NT-zDUgvb7WrPNdcv5gAJwPRp1nvyeeS_IxImik33PhCaqpEv_ZnrBmYwdfKaVUMGJI6iJDKO50cx_b1zUj_uF7zspcKXn_bXTUUflWNbp7LL4A8cVmnnnTHzVc7X4HDRktrD710fsDC3NZ2gRgy6HRaCVE2f-UA2mbTZjF5SKSqhu9K8HtU4hstGWoFcAmZYDjS4D7vgPc1lXGTuvOkMsU0WY6oeBHHgLJj2yxzc0eE2t68oTh7KcpOJFNdjmQtKOSDsVQWWeU26paAZ844OfvjnjFwjXGBqHo8C0svV_U3p2ZieUT1ZJNiHR8epRjYiDLzqVqP95AZSwC4Hs-yxLN3zpFSQ_lCiND3PNEUsRfSj65BnIUDhpSr4GoFvl_yyMiR-xGm9HjU13oOgvHDoZ07IndjJVkFzbQoX02uTvnpxxVjNfPMzQ9E4iXTtMq1Xqsfb5_jnMGLPoL33nmKUk90g3blSC37JHxbeW4mkjdqq0R9_FgFZ4ZOVzu4ZBcLwBWBzZ4tUXyNV2KlfkJKPkRnFtgoe2MGek799CYK43GnisrF5OnYnp6uOC7ZNzQFWejZaM_D45Vz9N8us8eYdu-hkLKH89jKL1fFc4R4t9qMPHC0ye0jE9WXIj-EizqKgHQ9dtTYRfZSiQcgPoCBKc_lDXb4oR445cMi332UwMbR_tuVfI7RlPC9_4Pdd6um5VPTJBfJLPouKcRCnqzZ-_nBf8EpFNhX3pnEy9cueWKwzbmGXwmV-2yf5OPlXhfe1WczVfJCgjuEqcbZifS-pPa7RiaCMC2pDVsismNuMjeUMT_YlhZBD0rmtVa8ogdk_ROJQEeOvvEKD12O05LT7RpZZWfO_gBogmLNBwvkduyxyR9QVwxbrzbIn45FgmpCI5TryPggk2h8X0ufC8ncqRYSAvrpudbJ6uP75m8jRJuGDEPCv9qJElPOJqMU8uC_iWfxHAfCX9hyoSwRnTygrLY6v2BTdJbKte39m1fLahEyG35WyyAnD0rAyYJpAVwul9_pKCZGcvZ10F8Tb-qmNC3H35BjNkU4PI-6JjWaO05D8IDdrYuopVvLNI6wzJOoF5ikY4zPMv4wpiJeRSJSrTW_xRhgCitdht4GlynyJCTpfNsk_lW3CooZsUbNiempfy-8OEROQaTthfqTz9XYWd5s_TUrntjWZBk0QfiYaohCiZm1fym6wCUgmMAhjQJBT9xQlQ34QrTHAwIcrKVXlZYuSl0mxtbFySUWEY0C54sJXeST4ThCZVMqsz3uuWL3MWDqCnm2J3WVr-RsajxlvV3a74NH5HLROppIjzAk0LGD49kSm_Yr68ScumrcsCZyq6byUTv_eH6i9bQlu2JVm6wxSFH50VV1xdbH16jk5LMJWWK9MW6XLVvubizWxdiqJ0r-6DEF5M74ZW5Rj-sBuApKxOjGkASBiO7795qbfof6Lfm076m4v49wexZ1ySeoNtfAe6GZX-4iX9WJ2OIYlNdwB6lInk_4rD5fwoLZexA5PF9LfkciTykudRr_utFSpyZHYk3wqPdowRVsOhwG4Ll5H37taN3hXDOhxEyc4kRSMYvKMh23OSzQhOCSI-c6v1j0G4tESYkYpU1SE9yYGaYcUSrswPe6pjHahcPqfIBwnUeNwLAGUf_hXvroMo5FiRkunPwzx6PBY9I3eDBpdwZ1HoUVFBpoAHiDhWbJCntgUghK2ge5OBw12h24BSP_amhpnt8nP-7lZ5LgJBInQnPwMpm_gxk8KI__OX4Rml4XUVAPnOnalkNZWXCvweXERgUNEj3d7JVBd2EBCKhc8W20TKxK2kMgY7ejKHJVWp1lLSTSkS6glpQL7NHndgH_d1I_RL2PNicWGuxjsKrFE2zpjOTwnXm2Bd3ODgF4cE_ORU42DJClbLrYn2gPDnPfuPkWqpBxd5YIyjGOeinoV4w5vWvfC7KF9p74hH4Q_uFfHDERFyNWvUqtP0hGluvkCmxM8tnZMxo27Cu_fYucC6wzerAqczo9pK1lnUIwJfJDRpVV28FQ5Nnkd5ctqNo7ErE2NtsKlMuYYG6danWdjg65eZO3tzQWeaNlx_uw-YS7mKTQroLjN1FnCOqMqHvlUjAOzy0jgRd9hZ0EK_fwMLIhQfI8T6-5PsOAC0IBgkB28z-RTFNhbsF7YMXP3UcnhIVTGlGwlCJOrfncnqSftIp1gUnkAhR4mhFi_xrISpOYJSV6fBHQEHD0EnJ-w6-4o9O2LaJtUi3V963ziDzOsTcKLcxg6UXP9jncCwHE3eugIh2N-MCXGMFn11VNSBYrx_BHIRP3nQrB6k3ljuK_Zux_ahHFKhQfqSkrBnkg7-Rq0NWG88cTZWr355IDzhomBsVM9k-hp5UIpIo2dKSvZlNF1r-3pvcQ76UIy0YQEfgwOJGnAToUHTML_vhfboISC_hz4BPoLJ-uqaVhs8qBASHKs4j5_W0SiXQ_Po6PUcon9DvUj36zqt875JdJlggoZvVWmChmKz5aLKfbFHz32FNBPODojtyokEJcaGNth63_uTCnO8MgRIbtBL-MLjXZI7lxaogKQ6o0PSVQw7h4pQfpEvdG5BPryGyWAtqW06wRGYXieQWa1AxlKn5y-0b3rX3uepgVS7eeeDuA9tXHLVQz8sLh_hjAYNL8OwR2LusF4R1714gENzQcS54MgPmTLkTP9B2Lk05FqIbJro1rfeqSOpbmviXqLaHrwE4uHe89oJWmKcjtufzDURpTsDOpJvnNMUo_pG9dfp3yoOh4eYWKV4xu66lK3O1vXF8IOr5YMF3_ckrVyqt0i1Woqx46H5bdEARMT6blTHgREYwpc857iuU9fEC2FnDzImlT-DhqR4n_2hXeWO2puXXfS79A3WTAOTBQapSQjF7X-xa2vXLke674QypK4xf978JaTI5LBifAbeuz6GYjUnx4pARSenwhwH3mnjcYFecqVi4mN7q9pWwtlGSf3bV-k7oiXNohIkVe1jxRlgl-pckYglamFkUC0fk1QaTfdir9fBL7JTyfKYrmWhyL8OuW-cWFYZNCvgGO1xj-viiT3KRTSi2XKqm9IbevPy7MLF7oMHJGR4GrUNgyt_w79Yl6DjnzcbCNM5XFDAVhSP8DSQQ6BVyVA5tglU0hK-2SnbqryT10Ghp4VR3Pe8IhFBvDINAtU7PzAsH3YZF0-ULYTReqzm8lbpxOTXkkMynbsik2511xXsG0kEjXI8JG5xbLPe6EeSxTMFKixvjSz9fD_VuxERmUf5t0egoifU8xNfQ6if-Ait_dgldChB0");
    const find = s => root.querySelector(s);
    if (host) {
        const section = find('section');
        section.className = 'pc-rule-pane';
        section.removeAttribute('role');
        find('header strong').textContent = presetName;
        find('[data-back]').remove();
        const heading = document.createElement('h3');
        heading.textContent = __xT("NTNJCj58YfA");
        find('#z-sample').parentElement.before(heading);
        find('#z-rule-save').classList.add('z-btn');
        find('#z-run').classList.add('z-btn');
    }
    const pattern = find('#z-pattern'), replacement = find('#z-replace'), output = find('#z-output');
    find('header span').textContent = rule.scriptName;
    pattern.value = rule.findRegex || '';
    replacement.value = rule.replaceString || '';
    const markdown = find('#zr-markdown'), promptOnly = find('#zr-prompt'), title = find('#zr-name'), active = find('#zr-active');
    const scopes = Array.from(root.querySelectorAll('.zr-config [value]'));
    let picker;
    const reset = () => {
        title.value = rule.scriptName || '';
        if (scope)
            scope.value = rule.promptOnly ? 'prompt' : rule.placement?.length === 1 && [1, 2].includes(rule.placement[0]) ? String(rule.placement[0]) : 'custom';
        picker?.sync();
        active.checked = !rule.disabled;
        promptOnly.checked = !!rule.promptOnly;
        markdown.checked = !!rule.markdownOnly;
        for (const el of scopes)
            el.checked = rule.placement?.includes(Number(el.value)) || false;
    };
    let scope;
    if (host) {
        const config = find('.zr-config');
        const actions = config.lastElementChild;
        const advanced = document.createElement('details');
        advanced.className = 'wb-options';
        advanced.innerHTML = __xT("MHBg0Zb4CxYZO61d-CLFtxpCa9GzgoXWg5m9xz2whF62CnsHDIM-4cDfukYrmvJIjuEJUX_cf5A");
        advanced.append(actions);
        const edit = find('.zr-edit');
        config.append(edit);
        const nameField = title.parentElement;
        nameField.replaceWith(title);
        title.setAttribute('aria-label', __xT("zqPblpIXODb"));
        scope = document.createElement('select');
        scope.setAttribute('aria-label', __xT("FprpCkFu04x"));
        for (const [label, key] of [[__xT("V3iFNrFq-VA"), '2'], [__xT("9kdqD1Fq3fA"), '1'], [__xT("B0_YfJgr"), 'prompt'], [__xT("RUMJQetw"), 'custom']])
            scope.add(new Option(label, key));
        edit.before(scope);
        scope.onchange = () => {
            if (scope.value === 'custom') {
                advanced.open = true;
                return;
            }
            const prompt = scope.value === 'prompt';
            promptOnly.checked = prompt;
            if (prompt)
                markdown.checked = false;
            for (const el of scopes)
                el.checked = prompt || el.value === scope.value;
        };
        actions.onchange = () => { scope.value = 'custom'; picker?.sync(); };
        const bound = document.createElement('details');
        bound.className = 'wb-bound';
        bound.innerHTML = __xT("wAqNaEGyh1jp9htvPMjRIE9GCchJVm1iJ1IEDshWsrK") + tools.bound + '</summary>';
        for (const name of tools.names) {
            const line = document.createElement('p');
            line.textContent = name;
            bound.append(line);
        }
        const binder = find('[data-op=bind]');
        const reveal = document.createElement('button');
        reveal.type = 'button';
        reveal.className = 'z-btn';
        reveal.textContent = __xT("4__9UxH9YVr");
        reveal.onclick = () => binder.click();
        bound.append(reveal);
        find('footer').before(bound, advanced);
        const heading = find('h3');
        heading.append(find('.zr-examples'));
        find('#z-output').parentElement.firstChild.nodeValue = __xT("8h2MDdvPm3b");
    }
    reset();
    const changed = () => markdown.checked !== !!rule.markdownOnly || promptOnly.checked !== !!rule.promptOnly || title.value !== (rule.scriptName || '') || active.checked === !!rule.disabled ||
        scopes.some(el => el.checked !== !!rule.placement?.includes(Number(el.value)));
    const examples = [['/[ \\t]+$/gm', ''], [__xT("OxyvbPPwl_cGdQWoUr2"), '"'], ['/\\n{3,}/g', '\n\n']];
    root.querySelectorAll('.zr-examples button').forEach((b, i) => b.onclick = () => {
        [pattern.value, replacement.value] = examples[i];
        find('#z-run').click();
    });
    let worker, timer, busy = false, debounce;
    if (!tools)
        find('.zr-edit').remove();
    else {
        find('[data-op=bind]').textContent += __xT("3FDRl_lT") + tools.bound;
        find('[data-op="-1"]').disabled = tools.first;
        find('[data-op="1"]').disabled = tools.last;
        find('.zr-edit').onclick = async (e) => {
            const op = e.target.dataset.op;
            if (!op || !root.mayLeave())
                return;
            busy = true;
            try {
                if (await tools.act(op) && !host)
                    root.remove();
            }
            catch (e) {
                toastr.error(e.message);
            }
            finally {
                busy = false;
            }
        };
    }
    for (const b of root.querySelectorAll('.zr-actions button')) {
        b.type = 'button';
        b.className = 'z-btn';
    }
    function stop() { worker?.terminate(); clearTimeout(timer); clearTimeout(debounce); }
    root.stop = stop;
    find('#z-run').onclick = () => {
        stop();
        try {
            if (!pattern.value)
                throw Error(__xT("ujuWhzkLJv5VqjPBq0_we2"));
            const url = URL.createObjectURL(new Blob(['(' + replaceWorker.toString() + ')()'], { type: 'text/javascript' }));
            try {
                worker = new Worker(url);
            }
            finally {
                URL.revokeObjectURL(url);
            }
            const finish = msg => { stop(); output.value = msg; };
            worker.onmessage = e => {
                if (host)
                    output.parentElement.firstChild.nodeValue = typeof e.data === 'string' ? __xT("3gg3gOG6SA-PZ0") : __xT("Gef1AplT") + e.data.count + __xT("ciGWGhbshuwc8c404vPjlICC");
                finish(typeof e.data === 'string' ? e.data : e.data.text);
            };
            worker.onerror = () => finish(__xT("9OrEgpcKLjzlPK"));
            worker.postMessage({ pattern: pattern.value, replacement: replacement.value, sample: find('#z-sample').value });
            timer = setTimeout(() => finish(__xT("yugTpsu-nCTJdXFHtPBA52")), 800);
        }
        catch (err) {
            output.value = err.message;
        }
    };
    root.mayLeave = () => {
        if (busy)
            return false;
        if ((changed() || pattern.value !== (rule.findRegex || '') || replacement.value !== (rule.replaceString || '')) && !confirm(__xT("p8at-v2yN7u0s0gTzeZ")))
            return false;
        stop();
        reset();
        pattern.value = rule.findRegex || '';
        replacement.value = rule.replaceString || '';
        return true;
    };
    if (!host)
        find('[data-back]').onclick = () => { if (root.mayLeave())
            root.remove(); };
    if (host)
        root.oninput = () => {
            stop();
            debounce = setTimeout(() => find('#z-run').click(), 250);
        };
    find('#z-rule-save').onclick = async () => {
        if (busy)
            return;
        if (!title.value.trim() || !pattern.value)
            return toastr.info(__xT("_rCUgliZnWk1oe7k-9rfoBWrmhPwM0"));
        try {
            const m = pattern.value.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            if (m)
                new RegExp(m[1], m[2]);
            else
                new RegExp(pattern.value);
        }
        catch (e) {
            output.value = e.message;
            return;
        }
        if (!confirm(__xT("M_XQyxfDLI9ro93s") + presetName + __xT("-zOW7K")))
            return;
        busy = true;
        try {
            const placement = new Set(rule.placement || []);
            for (const el of scopes)
                placement[el.checked ? 'add' : 'delete'](Number(el.value));
            await save({ ...rule, scriptName: title.value.trim(), disabled: !active.checked, promptOnly: promptOnly.checked, markdownOnly: markdown.checked, placement: [...placement], findRegex: pattern.value, replaceString: replacement.value });
            stop();
            if (host) {
                rule = { ...rule, findRegex: pattern.value, replaceString: replacement.value };
            }
            else
                root.remove();
        }
        catch (err) {
            output.value = err.message;
        }
        finally {
            busy = false;
        }
    };
    if (host)
        picker = popupChoices(root, [scope]);
    if (host)
        host.replaceChildren(root);
    else
        overlayParent().append(root);
}
