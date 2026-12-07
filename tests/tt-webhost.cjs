const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const fixture = process.env.ZERO_TT_FIXTURE;
const vendor = path.join(fixture, 'vendor');
const source = path.resolve(__dirname, '..');
const umbrella = process.env.ZERO_UMBRELLA_FIXTURE;
const dropdownSource = "/fixture/umbrella-dropdown.js";
const bridgeBundle = '/fixture/umbrella-groups.js';
const prefix = '/scripts/extensions/third-party/Zero/';
const origin = 'http://127.0.0.1:41251';
const types = { '.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml' };
const baseHtml = fs.readFileSync(path.join(vendor, 'index.html'), 'utf8').replace('src="init.js"', 'src="/fixture/boot.mjs"');
const manifests = fs.readdirSync(path.join(vendor, 'scripts/extensions')).filter(name => fs.existsSync(path.join(vendor, 'scripts/extensions', name, 'manifest.json')))
    .map(name => ({ name, type:'system' })).concat({ name: 'third-party/Zero', type: 'local' });
const prelude = `
  if (request.url === '/api/settings/get') {
    const out = handle(request);
    const data = JSON.parse(out.body);
    const settings = JSON.parse(data.settings);
    settings.main_api = 'openai';
    settings.oai_settings.preset_settings_openai = 'Alpha';
    settings.oai_settings.bind_preset_to_connection = false;
    settings.extension_settings.quickReplyV2 = { isEnabled:true, config:{ setList:[{set:'Review QR',isVisible:true}] } };
    const make = (title, id, withShared) => {
      const models = { ...settings.oai_settings, prompts: [{ identifier: id, name: title + ' prompt', content: 'Synthetic content', role: 'system', system_prompt: false }], prompt_order: [{ character_id: 100001, order: [{ identifier: id, enabled: true }] }] };
      models.extensions = withShared ? { baibaiToolkit: { presetPromptGroups: { version: 1, groups: [{ id: 'folder-' + id, name: title + ' shared', order: 0, collapsed: false }], prompts: { [id]: { groupId: 'folder-' + id }, stale: {groupId: 'folder-' + id} } } } } : {};
      return models;
    };
    const layout=make("Layout","first",false);
    const definitions=["first","a1","a2","b1","b2","middle","last"];
    layout.prompts=definitions.map(identifier=>({identifier,name:identifier,content:"Synthetic content",role:"system",system_prompt:false}));
    layout.prompt_order[0].order=["first","a2","middle","b2","a1","b1","last"].map(identifier=>({identifier,enabled:true}));
    layout.extensions={baibaiToolkit:{presetPromptGroups:{version:1,groups:[{id:"a",name:"First group",order:"10",collapsed:false},{id:"b",name:"Second group",order:"2",collapsed:true}],prompts:{a1:{groupId:"a"},a2:{groupId:"a"},b1:{groupId:"b"},b2:{groupId:"b"}}}}};
    const local = make('Local','local-id',false);
    local.prompts.unshift({ ...local.prompts[0], identifier:'local-start', name:'Local start' });
    local.prompts.push({ ...local.prompts[0], identifier:'local-end', name:'Local end' });
    local.prompt_order[0].order=local.prompts.map(({identifier})=>({identifier,enabled:true}));
    data.settings = JSON.stringify(settings);
    data.openai_settings = [JSON.stringify(layout),JSON.stringify(globalThis.fixturePresetSaves?.Alpha ?? make('Alpha','alpha-id',true)), JSON.stringify(make('Beta','beta-id',true)), JSON.stringify(local)];
    const extra = Array.from({length:8}, (_, i) => 'Synthetic extra ' + i);
    data.openai_setting_names = ['Layout','Alpha', 'Beta', 'Local', ...extra];
    data.openai_settings.push(...extra.map((name, index) => JSON.stringify(make(name, 'extra-id-' + index, false))));
    data.openai_setting_names.push("Layout Saved");
    data.openai_settings.push(JSON.stringify(layout));
    return { ...out, body: JSON.stringify(data) };
  }`;
const boot = fs.readFileSync(path.join(fixture, 'boot.mjs'), 'utf8').replace('fixture.backend.handle = request => {', 'fixture.backend.handle = request => {' + prelude);

async function run(browser, mobile) {
    const context = await browser.newContext(mobile ? { viewport:{width:360,height:760}, isMobile:true, hasTouch:true } : { viewport:{width:1260,height:800} });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    const errors=[], failed=[];
    page.on('pageerror', error=>errors.push(error.stack || error.message));
    page.on('console', message=> { if(message.type()==="error" || /Failed to save pending preset/.test(message.text())) errors.push(message.text()); });
    await context.route('**/*', async route => {
        const u = new URL(route.request().url());
        if (u.origin !== origin) return route.abort();
        const n = decodeURIComponent(u.pathname);
        if (umbrella && n === dropdownSource) return route.fulfill({path:path.join(umbrella,"src/dropdown-beautify.js"),contentType:"text/javascript"});
        if (umbrella && n === bridgeBundle) return route.fulfill({path:path.join(umbrella,'src/baibai-preset.bundle.js'),contentType:'text/javascript'});
        if (n === "/tauri/web-host/install.js") {
            const host=fs.readFileSync(path.join(vendor,n.slice(1)),"utf8");
            return route.fulfill({contentType:"text/javascript",body:host.replace("const commands = {",
                "const commands = { save_preset: ({ dto }) => { globalThis.fixturePresetSaves ??= {}; globalThis.fixturePresetSaves[dto.name] = JSON.parse(dto.preset_json); return { name:dto.name }; },")});
        }
        if (n === '/') return route.fulfill({ contentType:'text/html',body:baseHtml });
        if (n === '/fixture/boot.mjs') return route.fulfill({contentType:'text/javascript',body:boot});
        if (n === '/fixture/extensions.json') return route.fulfill({json:manifests});
        if (/^\/fixture\/(theme\.json|settings\.json|web-host-fixture\.mjs)$/.test(n)) return route.fulfill({path:path.join(fixture,n.slice(9)),contentType:types[path.extname(n)]});
        const inZero = n.startsWith(prefix), root = inZero ? source : vendor;
        const file = path.resolve(root,n.slice(inZero ? prefix.length : 1));
        if (!file.startsWith(root + path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
            if(inZero) failed.push(n);
            return route.fulfill({status:404,body:''});
        }
        return route.fulfill({path:file,contentType:types[path.extname(file)] || 'application/octet-stream'});
    });
    try {
        await page.goto(origin+'/?host='+(mobile?'android':'windows'),{waitUntil:'domcontentloaded'});
        await page.waitForFunction(() => window.Zero && document.querySelector('#settings_preset_openai option') && document.querySelector('#zero-preset-manager-btn') && document.querySelector('#chat .mes_text'), undefined, {timeout:30000});
        let wandTheme;
        if (process.env.ZERO_WAND_THEME) {
            const theme = JSON.parse(fs.readFileSync(process.env.ZERO_WAND_THEME, "utf8"));
            wandTheme = await page.addStyleTag({content: theme.custom_css.replace(/@import[^;]+;/g, "")});
        }
        await page.evaluate(async () => (await import("/scripts/extensions.js")).showHideExtensionsMenu());
        const wand = page.locator("#extensionsMenuButton");
        await wand.evaluate(el=>el.click());
        const entry = page.locator("#extensionsMenu #zero-preset-manager-btn");
        await entry.waitFor({state:"visible"});
        const menuGeometry = await entry.evaluate(node => {
            // Sample a peer in the same menu so any theme styles are applied to both.
            const peer = document.createElement("div");
            peer.className = "list-group-item flex-container flexGap5 interactable";
            peer.innerHTML = '<div class="fa-solid fa-masks-theater extensionsMenuExtensionButton" aria-hidden="true"></div><span>小剧场</span>';
            node.after(peer);
            const geometry = row => {
                const box = row.getBoundingClientRect();
                const icon = row.firstElementChild.getBoundingClientRect();
                const label = row.lastElementChild.getBoundingClientRect();
                return { iconWidth:icon.width, iconInset:icon.left-box.left, textInset:label.left-box.left, rowHeight:box.height, color:getComputedStyle(row).color };
            };
            const result = { entry:geometry(node), peer:geometry(peer) };
            peer.remove();
            return result;
        });
        assert.deepEqual(menuGeometry.entry, menuGeometry.peer);
        assert(menuGeometry.entry.iconWidth > 0);
        await entry.click();
        const manager = page.locator("#zero-preset-manager-panel");
        await manager.waitFor({state:"visible"});
        await manager.locator('[data-tab="manage"].zero-tab-link').click();
        const manage=manager.locator("#zero-tab-manage");
        const filter=manage.locator("#manage-folder-filter");
        const folderName=manage.locator("#manage-folder-name");
        const moveBar=manage.locator("#manage-folder-move-bar");
        const optionsMenu=page.locator("#gr-global-dropdown-container");
        await manage.locator(".manage-preset-row[data-name=Alpha]").waitFor();
        assert.equal(await moveBar.isVisible(),false);
        assert.equal(await manage.locator("#manage-folder-open-edit").isVisible(),false);
        await manage.locator("#manage-folder-open-new").click();
        await folderName.fill("常用预设");
        await manage.locator("#manage-folder-save").click();
        const folderId=await filter.locator("option").filter({hasText:"常用预设"}).getAttribute("value");
        const alpha=manage.locator(".manage-preset-row[data-name=Alpha] input");
        const beta=manage.locator(".manage-preset-row[data-name=Beta] input");
        await alpha.check();
        assert.equal(await manage.locator("#manage-delete").isDisabled(),true);
        await beta.check();
        await manage.locator("#manage-folder-open-move").click();
        const target=manage.locator("#manage-folder-destination");
        if (umbrella) {
            await page.evaluate(async url=>{const {installDropdownBeautify}=await import(url);globalThis.disposeFixtureDropdown=installDropdownBeautify("st");},dropdownSource);
            if(mobile) await target.tap(); else await target.click();
            const formatted=optionsMenu.locator(".gr-option").getByText("常用预设",{exact:true});
            await formatted.waitFor({state:"visible"});
            if(mobile) await formatted.tap(); else await formatted.click();
            await page.waitForFunction(id=>document.querySelector("#manage-folder-destination").value===id,folderId);
            await page.evaluate(()=>globalThis.disposeFixtureDropdown());
        } else await target.selectOption(folderId);
        await manage.locator("#manage-folder-move").click();
        await manage.getByText("常用预设",{exact:true}).filter({visible:true}).first().waitFor();
        await filter.selectOption(folderId);
        await manage.locator("#manage-folder-open-edit").waitFor({state:"visible"});
        await manage.locator("#manage-folder-open-edit").click();
        assert.equal(await folderName.inputValue(),"常用预设");
        await folderName.fill("写作预设");
        await manage.locator("#manage-folder-save").click();
        await filter.locator("option").filter({hasText:"写作预设"}).waitFor({state:"attached"});
        assert.equal(await manage.locator(".manage-preset-row").count(),2);
        await filter.selectOption("@all");
        await manager.locator('[data-tab="settings"].zero-tab-link').click();
        const notes=manager.locator(".zero-update-notes");
        await notes.locator("summary").scrollIntoViewIfNeeded();
        assert.equal(await notes.getAttribute("open"),null);
        assert.equal(await notes.locator(".zero-update-notes-badge").textContent(),"v1.0.12");
        await notes.locator("summary").press("Enter");
        await notes.getByText("上一版 · v1.0.11",{exact:true}).waitFor({state:"visible"});
        assert.equal(await notes.locator("section").count(),2);
        await manager.locator("#zero-settings-ui-toggle").click();
        await manager.locator("#zero-settings-theme-toggle").click();
        const bg=manager.locator("#zero-setting-theme-bgurl");
        const clear=manager.locator("#zero-clear-theme-bgurl-btn");
        await bg.waitFor({state:"visible"});
        const hostile=await page.addStyleTag({content:'input[type="text"] { min-width: 480px !important; width:100vw !important; }'});
        const layout=await bg.evaluate(el=>{
            const [row,field,button,section]=[el.parentElement,el,el.nextElementSibling,el.closest("#zero-settings-theme-body")].map(x=>x.getBoundingClientRect());
            return field.width>80 && button.width>15 && field.right<button.left && button.right<=row.right+1 && row.right<section.right;
        });
        assert(layout,"background URL and clear button must fit together");
        await bg.fill("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
        await bg.press("Tab");
        await clear.click();
        assert.equal(await bg.inputValue(),"");
        await hostile.evaluate(node=>node.remove());
        await page.evaluate(async prefix => {
            const module = await import(prefix + "preset-manager/main.js");
            module.closePanel();
        },prefix);
        if (wandTheme) await wandTheme.evaluate(node=>node.remove());
        const native = page.locator("#settings_preset_openai").first();
        const group = 'optgroup[data-zero-preset-folder][label="写作预设"]';
        await native.locator(group).waitFor({state:"attached"});
        const nativeOptions = await native.locator(group+" option").evaluateAll(rows=>rows.map(row=>[row.textContent,row.value]));
        assert.deepEqual(nativeOptions,[["Alpha","1"],["Beta","2"]]);
        assert.equal(await native.inputValue(),"1");
        await native.evaluate(el=>{ const marker=new Option("Synthetic native addition", "99"); marker.dataset.fixtureAdded="1";el.append(marker); });
        await native.locator('optgroup[label="未分组"] option[data-fixture-added]').waitFor({state:"attached"});
        await native.locator("[data-fixture-added]").evaluate(el=>el.remove());
        if (umbrella) {
            await page.locator("#leftNavDrawerIcon:visible").first().click();
            const currentNative=page.locator("#settings_preset_openai:visible").first();
            await currentNative.waitFor({state:"visible"});
            await page.evaluate(async url=>{
                const {installDropdownBeautify}=await import(url);
                globalThis.disposeFixtureDropdown=installDropdownBeautify("st");
            },dropdownSource);
            const tap = async locator => { if (mobile) await locator.tap(); else await locator.click(); };
            await tap(currentNative);
            const section=optionsMenu.locator(".gr-group-label").filter({hasText:"写作预设"});
            await section.waitFor({state:"visible"});
            const option=(value)=>optionsMenu.locator('.gr-option[data-value="' + value + '"]');
            await tap(section);
            assert.equal(await section.getAttribute("aria-expanded"),"false");
            await option("2").waitFor({state:"hidden"});
            await page.evaluate(()=>document.body.click());
            await optionsMenu.waitFor({state:"hidden"});
            await tap(currentNative);
            assert.equal(await section.getAttribute("aria-expanded"),"false");
            const searchCollapsed=optionsMenu.locator(".gr-search-input");
            await searchCollapsed.fill("Beta");
            await option("2").waitFor({state:"visible"});
            await searchCollapsed.fill("");
            await option("2").waitFor({state:"hidden"});
            await page.evaluate(async prefix=>{ document.body.click(); await (await import(prefix+"preset-manager/main.js")).showPanel(); },prefix);
            await manager.locator('[data-tab="stitch"].zero-tab-link').click();
            for (const id of ["stitch-preset-source", "stitch-preset-target"]) {
                await tap(manager.locator("#"+id));
                assert.equal(await section.getAttribute("aria-expanded"),"false");
                await option("Beta").waitFor({state:"hidden"});
                await optionsMenu.locator(".gr-search-input").fill("Beta");
                await option("Beta").waitFor({state:"visible"});
                await page.evaluate(()=>document.body.click());
                await optionsMenu.waitFor({state:"hidden"});
            }
            await page.evaluate(async prefix=>(await import(prefix+"preset-manager/main.js")).closePanel(),prefix);
            if (!(await currentNative.isVisible())) await page.locator("#leftNavDrawerIcon:visible").first().click();
            await tap(currentNative);
            await tap(section);
            assert.equal(await section.getAttribute("aria-expanded"),"true");
            await tap(option("2").locator(".gr-option-pin"));
            await optionsMenu.locator(".gr-group-label").filter({hasText:"已固定"}).waitFor({state:"visible"});
            assert.equal(await option("2").count(),1);
            await section.waitFor({state:"visible"});
            const search=optionsMenu.locator(".gr-search-input");
            await search.fill("Beta");
            await section.waitFor({state:"hidden"});
            await optionsMenu.locator(".gr-group-label").filter({hasText:"已固定"}).waitFor({state:"visible"});
            await page.evaluate(()=>{
                const {eventSource,event_types}=SillyTavern.getContext();
                globalThis.fixtureNativeSwitches=0;
                globalThis.fixtureCountSwitch=()=>{globalThis.fixtureNativeSwitches++;};
                eventSource.on(event_types.OAI_PRESET_CHANGED_BEFORE,globalThis.fixtureCountSwitch);
            });
            await tap(option("2"));
            await page.waitForFunction(()=>SillyTavern.getContext().getPresetManager("openai").getSelectedPresetName()==="Beta");
            await page.evaluate(async ()=>{await (await import("/scripts/openai.js")).getPresetApplicationPromise();const {eventSource,event_types}=SillyTavern.getContext();eventSource.removeListener(event_types.OAI_PRESET_CHANGED_BEFORE,globalThis.fixtureCountSwitch);globalThis.disposeFixtureDropdown();});
            assert.equal(await page.evaluate(()=>globalThis.fixtureNativeSwitches),1);
            await currentNative.selectOption("1");
            await page.waitForFunction(()=>SillyTavern.getContext().getPresetManager("openai").getSelectedPresetName()==="Alpha");
            await page.locator("#leftNavDrawerIcon:visible").first().click();
        }
        const contract = await page.evaluate(async prefix => {
            const {GroupManager, PresetManager, SnapshotManager, getOpenai} = await import(prefix+'qr-snapshot/state.js');
            const {oai_settings} = await getOpenai();
            const {eventSource, event_types, getPresetManager} = SillyTavern.getContext();
            const saved=getPresetManager('openai').getCompletionPresetByName('Alpha');
            const before=JSON.stringify(saved.extensions);
            const sourceBefore=JSON.stringify(oai_settings.extensions);
            const projected=GroupManager.get('Alpha');
            const other=GroupManager.get('Beta');
            GroupManager.rename('Alpha','folder-alpha-id','not allowed');
            GroupManager.assign('Alpha','folder-alpha-id',['foreign']);
            GroupManager.setCollapse('Alpha','folder-alpha-id',true);
            const collapsed=GroupManager.get('Alpha')[0]?.col;
            GroupManager.setCollapse('Alpha','folder-alpha-id',false);
            GroupManager._save('Alpha',[]);
            const unchanged=JSON.stringify(saved.extensions)===before && JSON.stringify(oai_settings.extensions)===sourceBefore;
            let events=0;
            let complete=false;
            const listener=async () => {events++;await new Promise(r=>setTimeout(r,240));complete=true;};
            eventSource.on(event_types.OAI_PRESET_CHANGED_BEFORE,listener);
            const switched=await PresetManager.switchPreset('Beta',{skipLinkage:true});
            eventSource.removeListener(event_types.OAI_PRESET_CHANGED_BEFORE,listener);
            let wrongTargetBlocked=false;
            try { await SnapshotManager.apply({presetName:'Alpha',entries:[]},{name:'Beta',prompts:[]}); } catch {wrongTargetBlocked=true;}
            const local=GroupManager.create('Local','Zero local');
            await PresetManager.switchPreset('Alpha',{skipLinkage:true});
            return {projected,other,collapsed,unchanged,events,complete,switched,wrongTargetBlocked,local:local?.name};
        }, prefix);
        assert.deepEqual(contract.projected.map(g=>[g.name,g.ids]),[['Alpha shared',['alpha-id']]]);
        assert.deepEqual(contract.other.map(g=>[g.name,g.ids]),[['Beta shared',['beta-id']]]);
        assert(contract.collapsed && contract.unchanged && contract.switched && contract.complete && contract.wrongTargetBlocked, JSON.stringify(contract));
        assert.equal(contract.events,1);
        assert.equal(contract.local,'Zero local');
        const button=page.locator('#zero-preset-btn');
        await button.waitFor({state:'attached'});
        await button.evaluate(b=>b.click());
        await page.getByText('Alpha shared',{exact:true}).waitFor({state:'visible'});
        const groupedSelect=page.locator("#zero-modal .zero-preset-select").first();
        assert.deepEqual(await groupedSelect.locator('optgroup[label="写作预设"] option').evaluateAll(rows=>rows.map(row=>row.value)),["Alpha","Beta"]);
        if (umbrella) {
            await page.evaluate(async url=>{const {installDropdownBeautify}=await import(url);globalThis.disposeFixtureDropdown=installDropdownBeautify("night");},dropdownSource);
            if(mobile) await groupedSelect.tap(); else await groupedSelect.click();
            await optionsMenu.locator(".gr-group-label").getByText("写作预设",{exact:true}).waitFor({state:"visible"});
            const option=optionsMenu.locator('.gr-option[data-value="Beta"]');
            if(mobile) await option.tap(); else await option.click();
            await page.waitForFunction(()=>SillyTavern.getContext().getPresetManager("openai").getSelectedPresetName()==="Beta");
            await page.locator("#zero-modal.open").waitFor({state:"visible"});
            await page.evaluate(()=>globalThis.disposeFixtureDropdown());
            await groupedSelect.selectOption("Alpha");
            await page.getByText('Alpha shared',{exact:true}).waitFor({state:'visible'});
        }
        await page.evaluate(async prefix => {
            const {getOpenai}=await import(prefix+'qr-snapshot/state.js');
            const {oai_settings}=await getOpenai();
            const {eventSource,event_types}=SillyTavern.getContext();
            oai_settings.extensions.baibaiToolkit.presetPromptGroups.groups[0].name='Alpha renamed';
            await eventSource.emit(event_types.SETTINGS_UPDATED);
        }, prefix);
        await page.getByText('Alpha renamed',{exact:true}).waitFor({state:'visible'});
        if (umbrella) {
            await page.evaluate(async bridgeBundle => {
                const {enablePresetGrouping} = await import(bridgeBundle);
                if (!document.getElementById("completion_prompt_manager_list")) document.getElementById("completion_prompt_manager")?.append(Object.assign(document.createElement("ul"),{id:"completion_prompt_manager_list"}));
                enablePresetGrouping({presetGroupingEditButtonInMenuEnabled:false,presetMobileWholeRowDragEnabled:false,presetVueDragLocked:true},()=>{});
            },bridgeBundle);
            const umbrellaTitle = page.locator("[data-preset-group-id=folder-alpha-id] .bai-bai-preset-group-title strong");
            await umbrellaTitle.waitFor({state:"attached"});
            const link = await page.evaluate(async prefix => {
                const {GroupManager, PresetManager, getOpenai} = await import(prefix+"qr-snapshot/state.js");
                const {oai_settings} = await getOpenai();
                const read=()=>oai_settings.extensions.baibaiToolkit.presetPromptGroups;
                GroupManager.rename("Alpha","folder-alpha-id","Renamed from Zero");
                const extra=GroupManager.create("Alpha","Added from Zero");
                GroupManager.assign("Alpha",extra.id,["alpha-id","beta-id"]);
                GroupManager.reorder("Alpha",[extra.id,"folder-alpha-id"]);
                const moved=read().prompts["alpha-id"].groupId===extra.id;
                const foreign=Object.hasOwn(read().prompts,"beta-id");
                const first=read().groups[0].id===extra.id;
                GroupManager.unassign("Alpha","alpha-id");
                const removed=!Object.hasOwn(read().prompts,"alpha-id");
                GroupManager.assign("Alpha","folder-alpha-id",["alpha-id"]);
                GroupManager.remove("Alpha",extra.id);
                GroupManager.rename("Beta","folder-beta-id","Cross-preset edit");
                return {moved,first,foreign,removed,beta:GroupManager.get("Beta")[0].name,remaining:read().groups.length};
            },prefix);
            assert.deepEqual(link,{moved:true,first:true,foreign:false,removed:true,beta:"Beta shared",remaining:1});
            await page.waitForFunction(()=>document.querySelector("[data-preset-group-id=folder-alpha-id] .bai-bai-preset-group-title strong")?.textContent==="Renamed from Zero");
            await page.waitForFunction(()=>SillyTavern.getContext().getPresetManager("openai").getCompletionPresetByName("Alpha").extensions.baibaiToolkit.presetPromptGroups.groups[0].name==="Renamed from Zero");
            await page.locator("[data-preset-group-id=folder-alpha-id] .bai-bai-preset-group-action-button.fa-pencil").evaluate(el=>el.click());
            const renameDialog=page.locator("dialog[open]").last();
            await renameDialog.locator("input, textarea").first().fill("Renamed from Umbrella");
            await renameDialog.locator(".popup-button-ok, .popup-button-ok-cancel .ok").first().click();
            await page.waitForFunction(()=>document.querySelector("[data-preset-group-id=folder-alpha-id] .bai-bai-preset-group-title strong")?.textContent==="Renamed from Umbrella");
            if (!await page.locator("#zero-modal.open").count()) {
                await page.locator("#zero-modal").waitFor({state:"hidden"});
                await button.evaluate(el=>el.click());
            }
            await page.locator("#zero-modal").getByText("Renamed from Umbrella",{exact:true}).waitFor({state:"visible"});
            await page.locator("#update_oai_preset").first().evaluate(el=>el.click());
            await page.waitForFunction(()=>globalThis.fixturePresetSaves?.Alpha?.extensions?.baibaiToolkit?.presetPromptGroups?.groups[0]?.name==="Renamed from Umbrella");
            const reopened=await page.evaluate(async prefix=>{const {PresetManager,GroupManager}=await import(prefix+"qr-snapshot/state.js");await PresetManager.switchPreset("Beta",{skipLinkage:true});const beta=GroupManager.get("Beta")[0]?.name;await PresetManager.switchPreset("Alpha",{skipLinkage:true});return [beta,GroupManager.get("Alpha")[0]?.name];},prefix);
            assert.deepEqual(reopened,["Beta shared","Renamed from Umbrella"]);
        }
        await page.locator('#zero-modal .zero-preset-select').selectOption("Layout");
        const entries = page.locator('#zero-modal .zero-panel.active');
        await entries.locator(".zero-entry[data-id=first]").waitFor({state:"visible"});
        const readRows = () => entries.locator(".zero-toolbar + div").evaluate(el => [...el.children].map(row=>row.dataset.gid ?? row.dataset.id).filter(id=>["a","b","first","middle","last"].includes(id)));
        assert.deepEqual(await readRows(),["first","a","middle","b","last"]);
        assert.equal(await entries.locator("[data-gid=__ungrouped]").count(),0);
        if (umbrella) {
            const nativeRows=page.locator(".bai-bai-preset-top-level-draggable");
            const layoutIds=["a","b","first","middle","last"];
            await page.waitForFunction(() => document.querySelector(".bai-bai-preset-top-level-draggable[data-pm-identifier=first]"));
            assert.deepEqual(await readRows(),await nativeRows.evaluateAll((rows,ids)=>rows.map(row=>row.dataset.presetGroupId || row.dataset.pmIdentifier).filter(id=>ids.includes(id)),layoutIds));
        }
        await page.evaluate(async prefix=>{
            const {PinnedManager}=await import(prefix+"qr-snapshot/state.js");
            if (!PinnedManager.isPinned("Layout","b1")) PinnedManager.togglePin("Layout","b1");
        },prefix);
        const bGroup=entries.locator("[data-gid=b]");
        await bGroup.locator(".zero-group-header").click();
        assert.deepEqual(await bGroup.locator(".zero-entry").evaluateAll(rows=>rows.map(row=>row.dataset.id)),["b2","b1"]);
        await page.evaluate(async prefix=>{
            const {PresetManager}=await import(prefix+"qr-snapshot/state.js");
            const pm=PresetManager.getPromptManager();
            const order=[...pm.getPromptOrderForCharacter(pm.activeCharacter)];
            const last=order.splice(order.findIndex(p=>p.identifier==="last"),1)[0];
            pm.removePromptOrderForCharacter(pm.activeCharacter);
            pm.addPromptOrderForCharacter(pm.activeCharacter,[last,...order]);
            const {eventSource,event_types}=SillyTavern.getContext();
            await eventSource.emit(event_types.SETTINGS_UPDATED);
        },prefix);
        await page.waitForFunction(()=>document.querySelector("#zero-modal .zero-panel.active .zero-toolbar + div")?.firstElementChild?.dataset.id==="last");
        assert.deepEqual(await readRows(),["last","first","a","middle","b"]);
        // Reopening through the actual QR button must resample the active prompt layout.
        await page.waitForTimeout(450);
        await page.evaluate(()=>{
            const {eventSource,event_types}=SillyTavern.getContext();
            const emit=eventSource.emit;
            window.resumeFixtureSettingsEvents=()=>{ eventSource.emit=emit; };
            eventSource.emit=function(type,...args){
                if (type===event_types.SETTINGS_UPDATED) return Promise.resolve();
                return emit.call(this,type,...args);
            };
        });
        await button.evaluate(el=>el.click());
        await page.locator("#zero-modal").waitFor({state:"hidden"});
        await page.waitForTimeout(250);
        await button.evaluate(el=>el.click());
        await entries.locator(".zero-entry[data-id=last]").waitFor({state:"visible"});
        await page.waitForTimeout(250);
        await button.evaluate(el=>el.click());
        await page.locator("#zero-modal").waitFor({state:"hidden"});
        await page.waitForTimeout(250);
        await page.evaluate(async prefix=>{
            const {PresetManager}=await import(prefix+"qr-snapshot/state.js");
            const pm=PresetManager.getPromptManager();
            const [first,...rest]=pm.getPromptOrderForCharacter(pm.activeCharacter);
            pm.removePromptOrderForCharacter(pm.activeCharacter);
            pm.addPromptOrderForCharacter(pm.activeCharacter,[...rest,first]);
        },prefix);
        await button.evaluate(el=>el.click());
        await entries.locator(".zero-entry[data-id=first]").waitFor({state:"visible"});
        await page.waitForFunction(()=>document.querySelector("#zero-modal .zero-panel.active .zero-toolbar + div")?.firstElementChild?.dataset.id==="first",undefined,{timeout:2500});
        assert.deepEqual(await readRows(),["first","a","middle","b","last"]);
        await page.evaluate(()=>window.resumeFixtureSettingsEvents());
        await page.waitForTimeout(200);
        await button.evaluate(el=>el.click());
        await page.locator("#zero-modal").waitFor({state:"hidden"});
        await page.evaluate(async prefix=>{await (await import(prefix+"preset-manager/main.js")).showPanel();},prefix);
        await manager.locator('[data-tab="stitch"].zero-tab-link').click();
        const stitchSource=manager.locator("#stitch-preset-source");
        const stitchTarget=manager.locator("#stitch-preset-target");
        await stitchSource.selectOption("Layout");
        await stitchTarget.selectOption("Layout Saved");
        const stitchA=manager.locator("#stitch-list");
        const stitchB=manager.locator("#stitch-peek-list");
        await stitchA.locator("[data-gid=b]").first().waitFor({state:"attached"});
        await stitchB.locator("[data-gid=b]").first().waitFor({state:"attached"});
        const orderA=await stitchA.evaluate(el=>Array.from(el.children).map(x=>x.dataset.gid||x.dataset.entryId).filter(id=>["a","b","first","middle","last"].includes(id)));
        const orderB=await stitchB.evaluate(el=>Array.from(el.children).map(x=>x.dataset.gid||x.dataset.entryId).filter(id=>["a","b","first","middle","last"].includes(id)));
        assert.deepEqual(orderA,["first","a","middle","b","last"]);
        assert.deepEqual(orderB,orderA);
        await page.evaluate(async prefix=>{
            const {PresetManager}=await import(prefix+"qr-snapshot/state.js");
            const pm=PresetManager.getPromptManager();
            const order=[...pm.getPromptOrderForCharacter(pm.activeCharacter)];
            const last=order.splice(order.findIndex(p=>p.identifier==="last"),1)[0];
            pm.removePromptOrderForCharacter(pm.activeCharacter);
            pm.addPromptOrderForCharacter(pm.activeCharacter,[last,...order]);
        },prefix);
        await stitchSource.dispatchEvent("change");
        await page.waitForFunction(()=>document.querySelector("#stitch-list")?.firstElementChild?.dataset.entryId==="last");
        await stitchB.locator("[data-gid=b]").first().waitFor({state:"attached"});
        assert.deepEqual(await stitchB.evaluate(el=>[...el.children].map(x=>x.dataset.gid||x.dataset.entryId).filter(id=>["a","b","first","middle","last"].includes(id))),orderB);
        await manager.locator("#stitch-mode-toggle").click();
        const groupB=stitchA.locator(".stitch-group[data-gid=b]");
        const bodyB=groupB.locator(".stitch-group-body");
        await bodyB.waitFor({state:"attached"});
        if (await bodyB.evaluate(el=>getComputedStyle(el).display==="none")) await groupB.locator(".stitch-group-header").click();
        const groupA=stitchA.locator(".stitch-group[data-gid=a]");
        if (await groupA.locator(".stitch-group-body").evaluate(el=>getComputedStyle(el).display==="none")) await groupA.locator(".stitch-group-header").click();
        await stitchA.locator('[data-entry-id="last"] .stitch-item-cb').check();
        await stitchA.locator('[data-entry-id="middle"] .stitch-item-cb').check();
        await manager.locator("#stitch-range").click();
        assert.deepEqual(await stitchA.locator(".stitch-item-cb:checked").evaluateAll(rows=>rows.map(r=>r.closest("[data-entry-id]").dataset.entryId)),["last","first","a2","a1","middle"]);
        for(const list of [stitchA,stitchB]){
            assert.deepEqual(await list.locator("[data-gid=b] [data-entry-id]").evaluateAll(rows=>rows.map(r=>r.dataset.entryId)),["b2","b1"]);
            assert.equal(await list.locator("[data-gid=__ungrouped]").count(),0);
        }
        await page.evaluate(async prefix=>(await import(prefix+"preset-manager/main.js")).closePanel(),prefix);
        await page.waitForTimeout(250);
        await button.evaluate(el=>el.click());
        await entries.locator(".zero-entry[data-id=first]").waitFor({state:"visible"});
        await page.evaluate(()=>{
            const zero=SillyTavern.getContext().extensionSettings.zero;
            zero.uiState.snapshotViewMode="profiles";
            zero.modelProfiles={Layout:[{id:"legacy-profile",name:"Legacy model profile fixture"}]};
        });
        const themeWidth=await page.addStyleTag({content:'input[type="text"].zero-input { width:100vw!important; min-width: 480px!important; }'});
        const assertNameFits = async dialog => {
            const d=await dialog.evaluate(el=>{
                const [outer,b,i]=[el,el.firstElementChild,el.querySelector("input")].map(node=>node.getBoundingClientRect());
                const buttons=[...el.querySelectorAll("button")].map(node=>node.getBoundingClientRect());
                return {input:i.left>=b.left-1 && i.right<=b.right+1,box:b.left>=outer.left-1 && b.right<=outer.right+1,
                    actions:buttons.every(x=>x.left>=b.left-1 && x.right<=b.right+1),scroll:el.scrollWidth<=el.clientWidth+1};
            });
            assert.deepEqual(d,{input:true,box:true,actions:true,scroll:true});
        };
        await page.locator("#zero-modal .zero-preset-select").selectOption("Local");
        const localEntry=entries.locator(".zero-entry[data-id=local-id]");
        await localEntry.locator('[data-action="folder"]').evaluate(el=>el.click());
        await page.getByRole("button",{name:"就地新建分组",exact:true}).click();
        const inlineGroup=page.getByRole("dialog",{name:"新建分组并移入此条目",exact:true});
        await inlineGroup.getByRole("textbox").fill("In-place fixture");
        await inlineGroup.getByRole("button",{name:"确认",exact:true}).click();
        const localRows=await entries.locator(".zero-toolbar + div").evaluate(el=>[...el.children].filter(row=>row.dataset.id||row.dataset.gid).map(row=>row.dataset.id??row.querySelector(".zero-entry")?.dataset.id));
        assert.deepEqual(localRows.filter(id=>id?.startsWith("local-")),["local-start","local-id","local-end"]);
        await entries.locator(".zero-group").getByText("In-place fixture",{exact:true}).waitFor();

        await entries.getByRole("button",{name:"分组",exact:true}).click();
        const newGroup=page.locator("#zero-modal .zero-group-mgr-box").getByRole("button",{name:"新建分组",exact:true});
        await newGroup.click();
        const groupDialog=page.getByRole("dialog",{name:"分组名称",exact:true});
        await groupDialog.getByRole("textbox").fill("Synthetic new group");
        if(mobile) await page.setViewportSize({width:320,height:460});
        await assertNameFits(groupDialog);
        await groupDialog.getByRole("button",{name:"确认",exact:true}).click();
        const created=page.locator(".zero-group-mgr-row").filter({hasText:"Synthetic new group"});
        await created.locator('button[title="重命名"]').click();
        const rename=page.getByRole("dialog",{name:"重命名分组",exact:true});
        await assertNameFits(rename);
        await rename.getByRole("textbox").fill("Synthetic renamed");
        await rename.getByRole("button",{name:"确认",exact:true}).click();
        await page.locator(".zero-group-mgr-row").filter({hasText:"Synthetic renamed"}).waitFor({state:"visible"});
        await page.locator("#zero-modal .zero-group-mgr-box").getByRole("button",{name:"完成",exact:true}).click();
        if(mobile) await page.setViewportSize({width:360,height:760});
        await page.locator("#zero-modal .zero-preset-select").selectOption("Layout");
        await page.locator('#zero-modal .zero-tab[data-tab="snapshots"]').click();
        const snapshotBar=entries.locator(".zero-snapshot-toolbar");
        const toolbarLayout=await snapshotBar.evaluate(el=>{
            const bounds=el.getBoundingClientRect(), rect=e=>e.getBoundingClientRect();
            const buttons=[...el.querySelectorAll("button")].map(rect);
            const first=rect(el.querySelector(".zero-snapshot-toolbar-scopes button"));
            const create=rect(el.querySelector(".zero-snapshot-toolbar-new"));
            return {fits:buttons.every(r=>r.left>=bounds.left-1&&r.right<=bounds.right+1),targets:buttons.every(r=>r.height>=44),sameRow:Math.abs(first.top-create.top)<=4};
        });
        assert.deepEqual(toolbarLayout,{fits:true,targets:mobile?true:toolbarLayout.targets,sameRow:true});
        const here=snapshotBar.getByRole("button",{name:"当前预设",exact:true});
        const other=snapshotBar.getByRole("button",{name:"其他预设",exact:true});
        assert.equal(await here.getAttribute("aria-pressed"),"true");
        assert.equal(await entries.getByText("模型方案",{exact:true}).count(),0);
        await other.click();
        assert.equal(await other.getAttribute("aria-pressed"),"true");
        await here.click();
        assert.equal(await here.getAttribute("aria-pressed"),"true");
        await snapshotBar.getByRole("button",{name:"迁移导入",exact:true}).click();
        const migrationChoice=page.locator(".zero-migration-form-row select").nth(1);
        await migrationChoice.locator('option[value="__all_snaps_and_groups"]').waitFor({state:"attached"});
        assert.equal(await migrationChoice.locator('option[value="__model_profiles_only"]').count(),0);
        await page.getByRole("button",{name:"取消",exact:true}).filter({visible:true}).click();
        assert.deepEqual(await page.evaluate(()=>SillyTavern.getContext().extensionSettings.zero.modelProfiles),{Layout:[{id:"legacy-profile",name:"Legacy model profile fixture"}]});
        await page.locator('#zero-modal [title="新建快照"]').click();
        const dialog=page.getByRole('dialog',{name:'快照名称'});
        await dialog.waitFor();
        const input=dialog.getByRole('textbox');
        await input.fill('Synthetic snapshot');
        if(mobile) await page.setViewportSize({width:360,height:350});
        const dims=await dialog.evaluate(el=>{
            const [o,d,i,b]=[el.parentElement,el.firstElementChild,el.querySelector('input'),el.querySelector('button.primary')].map(e=>e.getBoundingClientRect());
            return {inputFits:i.left>=d.left && i.right<=d.right, dialogFits:d.left>=o.left && d.right<=o.right, buttonsFit:b.right<=d.right,scroll:el.parentElement.scrollLeft};
        });
        assert(dims.inputFits && dims.dialogFits && dims.buttonsFit && dims.scroll===0, JSON.stringify(dims));
        await dialog.getByRole('button',{name:'确认',exact:true}).click();
        await page.getByText('Synthetic snapshot',{exact:true}).waitFor({state:'visible'});
        await snapshotBar.getByRole("button",{name:"快照分组",exact:true}).click();
        await page.locator("#zero-modal .zero-group-mgr-box").getByRole("button",{name:"新建分组",exact:true}).click();
        await groupDialog.getByRole("textbox").fill("Synthetic snapshots folder");
        await assertNameFits(groupDialog);
        await groupDialog.getByRole("button",{name:"确认",exact:true}).click();
        await page.locator("#zero-modal .zero-group-mgr-box").getByText("Synthetic snapshots folder",{exact:true}).waitFor({state:"visible"});
        await page.locator("#zero-modal .zero-group-mgr-box").getByRole("button",{name:"完成",exact:true}).click();
        if (mobile) await page.setViewportSize({width:360,height:760});
        await themeWidth.evaluate(el=>el.remove());
        const openEditor = () => page.evaluate(async prefix => {
            const {openQuickEditor}=await import(prefix+"preset-manager/editor.js");
            await openQuickEditor("Layout","first","first");
        },prefix);
        await openEditor();
        const editor=page.locator("#zero-quick-editor");
        const draft=editor.locator("#quick-edit-content");
        const find=editor.locator(".zero-find-replace");
        await find.locator("summary").click();
        const query=find.locator("[data-quick-find]");
        const replace=find.locator("[data-quick-replacement]");
        const action = name => find.locator("[data-quick-find-action="+name+"]");
        const dimensions=await find.evaluate(el=>{
            const box=el.getBoundingClientRect(), rect=e=>e.getBoundingClientRect();
            const fields=[...el.querySelectorAll(".zero-find-field")].map(rect);
            const controls=[...el.querySelectorAll("button")].map(rect);
            return {fits:fields.concat(controls).every(r=>r.left>=box.left-1&&r.right<=box.right+1),stacked:fields[1].top>fields[0].top,targets:controls.every(r=>r.height>=44),joined:Math.abs(el.previousElementSibling.getBoundingClientRect().bottom-box.top)<=1};
        });
        assert.deepEqual(dimensions,{fits:true,stacked:true,targets:true,joined:true});
        await query.fill("word-that-cannot-match");
        await find.getByText("0 处",{exact:true}).waitFor();
        assert(await action("one").isDisabled());
        assert(await action("all").isDisabled());
        const original=await draft.inputValue();
        const longPrefix="一段很长的合成文字，用来检查自动换行。".repeat(130);
        const content=longPrefix+"\n甲.* 乙 甲.*\n甲.*";
        await draft.fill(content);
        await draft.evaluate(el=>{el.setSelectionRange(0,0);el.scrollTop=0;});
        await query.fill("甲.*");
        await find.getByText("3 处匹配",{exact:true}).waitFor({state:"visible"});
        await action("next").click();
        const selected=await draft.evaluate(el=>({text:el.value.slice(el.selectionStart,el.selectionEnd),start:el.selectionStart,scroll:el.scrollTop}));
        assert.equal(selected.text,"甲.*");
        assert.equal(selected.start,longPrefix.length+1);
        assert(selected.scroll>0);
        await action("previous").click();
        await find.getByText("3 / 3",{exact:true}).waitFor();
        await action("next").click();
        await replace.fill("        assert.equal(failed.length,0,failed.join(','));");
        await action("one").click();
        assert.equal(await draft.inputValue(),longPrefix+"\n        assert.equal(failed.length,0,failed.join(',')); 乙 甲.*\n甲.*");
        await action("all").click();
        assert.equal(await draft.inputValue(),longPrefix+"\n        assert.equal(failed.length,0,failed.join(',')); 乙         assert.equal(failed.length,0,failed.join(','));\n        assert.equal(failed.length,0,failed.join(','));");
        await find.getByText("已替换 2 处，未保存",{exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>globalThis.fixturePresetSaves?.Layout?.prompts?.find(p=>p.identifier==="first")?.content??null),null);
        await editor.locator("#close-quick-editor").click();
        await openEditor();
        assert.equal(await draft.inputValue(),original);
        await find.locator("summary").click();
        await query.fill("Synthetic");
        await find.getByText("1 处匹配",{exact:true}).waitFor();
        await replace.fill("Updated");
        await action("all").click();
        await editor.locator("#save-quick-edit").click();
        await page.waitForFunction(()=>globalThis.fixturePresetSaves?.Layout?.prompts?.find(p=>p.identifier==="first")?.content==="Updated content");
        assert.equal(failed.length,0,failed.join(','));
        assert(!errors.some(e=>e.includes(prefix)||e.includes('[Zero]')),errors.join('\n'));
        console.log(JSON.stringify({mobile,groupSync:true,mutableBridge:Boolean(umbrella),nativeChangeEvents:contract.events,wrongSnapshotBlocked:true,dialog:dims,saved:true}));
    } catch(error) {
        console.error(await page.locator('#zero-modal').evaluate(el=>el.textContent.slice(0,350)).catch(()=>''));
        console.error(JSON.stringify({mobile,errors,failed,detail:error.stack,dom:await page.evaluate(()=>({list:document.querySelector('#completion_prompt_manager_list')?.outerHTML.slice(0,600),groups:[...document.querySelectorAll('[data-preset-group-id]')].map(el=>el.dataset.presetGroupId),host:!!document.querySelector('.bai-bai-preset-vue-list-host'),saved:globalThis.fixturePresetSaves?.Alpha?.extensions?.baibaiToolkit?.presetPromptGroups, bridge:globalThis[Symbol.for('st-myriad-umbrella:preset-groups:v1')]?.canEdit('Alpha'),p:document.getElementById('completion_prompt_manager')?.id}))}));
        throw error;
    } finally {await context.close();}
}
(async ()=>{
  const browser=await chromium.launch(process.platform==='win32'?{channel:'msedge'}:{});
  try {await run(browser,true); await run(browser,false);}
  finally {await browser.close();}
})().catch(()=>{process.exitCode=1;});
