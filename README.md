# Zero Preset Manager (SillyTavern 预设管理器扩展)

## Zero 预设管理器 1.1.17 更新公告

- 对照详情遇到长预设名时，两边正文和工具栏保持对齐。电脑上悬停可看全名，手机上名称和操作分行显示。搜索框的清除按钮与字段选择分开。
- 对照切到“按分组”时先收起各组，点击组名展开。滚动时当前组标题吸顶，进入下一组时自动交接。可以全部展开或折叠当前筛选中的分组，原有勾选和更新范围保持不变。
- 在“快照 → 其他预设”点击“多选删除”，再点快照选中或取消。支持按快照名或预设名搜索、全选搜索结果、电脑 Shift 连选。确认前会提示完整备份数量。一次撤销可恢复整批快照和分组归属。
- 迁移副本改用“新版名称 - Zero”，重名时加短序号。保留最新迁移副本，下次用它作为旧版。通过 Zero 管理页改名或收到酒馆的预设改名通知时，迁入记录随副本保留。直接改文件名或跨设备只导出预设，可能丢失本机记录。

## Zero 预设管理器 1.1.16 更新公告

- 缝合迁移支持搜索条目和分组。点名称看详情，点行尾切换迁入或跳过。有冲突、位置变化或需要指定分组时，先核对再确认。
- 电脑端点“批量操作”后勾选，Shift 连选，Ctrl+A 选本页，Ctrl+Z 撤销。手机端长按条目或点“批量操作”，再点整行勾选或取消，底部执行操作。
- “全选”覆盖当前筛选和搜索结果的所有页。全选后点掉要保留的条目，再点“设为跳过”。执行后退出多选，切换筛选或搜索清空勾选。若默认都跳过，直接点少数要迁入的条目右侧即可。
- 生成前可检查新增、替换和跳过的数量。只生成副本，原预设保持不变。下次在本机用该副本更新时，会核对迁入分组与相邻条目。
- 电脑和手机的对照、自查增加“按分组”。默认保持原样，点一下可按组折叠，再点一次返回平铺。原有勾选、差异筛选和自查问题分类保留。
- 对照里，匹配项和仅 A 有的条目按 A 归组，仅 B 有的条目按 B 归组。折叠不改变批量操作的范围。
- 电脑端首次打开、切换分页和右键菜单减少重复绘制。展开大分组和滚动时，优先加载屏幕附近的条目。
- 手机端会在酒馆空闲时提前加载功能脚本。新版缝合先显示分组，展开后再生成条目。折叠时仍可整组选中。原版缝合优先绘制可见区域。
- 电脑端缝合 A/B 两栏会在空闲时分批准备条目。滚动期间暂停提前加载，减少滚轮上下滚动时的停顿。保留分组吸顶、拖动手柄、摘要和悬停高亮。
- 共享分组按酒馆中首个成员的位置显示，空组排在后面。Zero 自建分组保留手动顺序。此调整只影响显示，不重写预设或改变发送顺序。
- 保留原有高亮、菜单、拖放和手机端触屏选择。

Zero 是一款针对 SillyTavern 开发的第三方高级预设管理与增强插件。它极大地扩展了 SillyTavern 原生的 Chat Completion (OpenAI/Claude 等) 预设配置能力，提供了诸如 **快照备份、分组隔离、条目差异对照 (Diff)、预设缝合、快捷编辑器及合规自查** 等功能，并内置了完整的 **撤回/还原 (Undo/Redo)** 历史管理器。

---

## 目录与文件架构

整个扩展按照职责高内聚、模块间低耦合的原则，分为根入口、**快照/相机核心 (`qr-snapshot/`)** 和 **高级预设管理器 (`preset-manager/`)** 两大主目录。

```
Zero/
├── index.js                     # 扩展入口文件，负责加载、初始化以及向 SillyTavern 的 QR Bar 注入按钮
├── manifest.json                # 扩展元数据与样式声明文件
│
├── qr-snapshot/                 # 【模块 A：快照与基础状态】
│   ├── state.js                 # 核心状态机（管理快照、分组、隐藏、撤回历史等全局状态）
│   ├── style.css                # 快照管理界面与相机按钮的专属样式
│   └── ui.js                    # 快照管理控制面板 UI (渲染列表、应用/删除快照等)
│
└── preset-manager/              # 【模块 B：高级预设编辑与协同】
    ├── main.js                  # 预设管理器的主控面板（管理 Tabs 路由与基础骨架）
    ├── utils.js                 # 跨模块共享工具库（主题同步、下拉菜单重载等）
    ├── checker.js               # 合规自查模块（Token超限、宏错误提示）
    ├── contrast.js              # 差异对比分析器（两套预设的 Diff 视图与双向覆盖）
    ├── editor.js                # 所见即所得的高级代码编辑器（配合快捷短语）
    ├── stitch.js                # 预设缝合器（跨预设复制、删除、重排条目）
    ├── stitch-data.js           # 按目标条目定位，合并实时顺序和新条目的分组信息
    └── manage.js                # 预设宏观管理（批量 JSON 导入与导出）
```

---

## 核心功能模块详述

### 1. 扩展入口与骨架
* **[index.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/index.js)**: 
  * 监听 SillyTavern 的 `APP_READY` 和 `CHAT_CHANGED` 事件。
  * 在页面上方的 QR 栏中动态注入代表快照相机的按钮。
  * 预热 OpenAI 接口模块并调用 [preset-manager/main.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/main.js) 的初始化逻辑。

### 2. 快照核心 (QR Snapshot)
* **[qr-snapshot/state.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/qr-snapshot/state.js)**: 
  * 管理快照创建、修改与应用流程 (`SnapshotManager`)。
  * 管理条目分组 (`GroupManager`) 和隐藏状态 (`HiddenManager`)。
  * 维护全局的撤回/还原历史栈 (`HistoryManager`)，最大支持 5 步历史回滚。
* **[qr-snapshot/ui.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/qr-snapshot/ui.js)**: 
  * 渲染快照管理器的浮动主面板（展示快照列表、快照对比、分组控制等）。
  * 触发快照的**一键备份**与**精准还原**。

### 3. 高级预设协同管理 (Preset Manager)
* **[preset-manager/main.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/main.js)**: 
  * 构建预设管理主弹窗，利用 Tabs 实现对照、缝合、自查和管理四个页面的平滑切换。
  * 处理全局撤回/还原按钮的点击，刷新历史按键的状态。
* **[preset-manager/contrast.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/contrast.js)**: 
  * 提供两个预设（A 与 B）的多维比对，自动划分“匹配项”、“仅A有”、“仅B有”。
  * 双击条目可打开侧边比对 Diff，支持将条目内容一键复制/同步到对方。
* **[preset-manager/stitch.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/stitch.js)**: 
  * 允许对当前预设内的 prompt 块进行任意拖拽与复制，或一键“缝合”至其他预设中。
* **[preset-manager/editor.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/editor.js)**: 
  * 内置沉浸式编辑器，提供深色文本编辑框及常用短语面板，减少手动复制粘贴繁琐度。
* **[preset-manager/checker.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/checker.js)**: 
  * 读取选定预设的全局数据，检查是否有宏调用格式损坏或 Token 过长的问题。
* **[preset-manager/manage.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/manage.js)**: 
  * 执行批量的 JSON 配置导入导出，方便与他人共享或迁移预设环境。

---

## 核心功能之间的联动与协同关系

Zero 的高效体验建立在各模块紧密的数据和事件联动机制之上：

```mermaid
graph TD
    index[index.js 入口] -->|1. 初始化| pm_main[preset-manager/main.js]
    index -->|2. 点击相机按钮| qr_ui[qr-snapshot/ui.js]
    
    subgraph 状态共享层
        state[qr-snapshot/state.js]
    end
    
    qr_ui -->|读取/更新状态| state
    pm_main -->|激活标签页并驱动| sub_modules[对照/缝合/编辑器/管理/自查]
    
    sub_modules -->|读取数据/记录历史| state
    sub_modules -->|调用工具函数| utils[preset-manager/utils.js]
    
    state -->|3. 拦截任何数据修改| history[HistoryManager 撤回历史]
    history -->|4. 状态改变触发事件| pm_main
    
    utils -->|5. 强制重载菜单| native[SillyTavern 原生预设系统]
```

### 1. 快照（Snapshot）与预设系统（Preset System）的联动
* 当用户在 [qr-snapshot/ui.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/qr-snapshot/ui.js) 中点击“应用快照”时，调用 `state.js` 内的 `SnapshotManager.apply()`。
* 该操作会读取快照中的 enabled/disabled 状态，并自动识别当前预设相比快照新增的条目，将这些**新增条目全部置为禁用状态**（避免干扰历史设定的逻辑）。
* 数据被批量推送至 SillyTavern 的原生 openai promptManager，写入并自动执行原生渲染。

### 2. 状态管理器（State）与全局撤回系统（History）的拦截联动
* 在 `state.js` 的 `PresetManager.togglePrompt()`、`GroupManager.create()`、`LinkageManager.add()` 等所有写操作入口，都前置织入了 `HistoryManager.record()`。
* 不管操作发生在快照面板（`qr-snapshot`）还是高级编辑器（`preset-manager`）的缝合、对照、管理面板中，**每一次微小的修改都会被捕获并推入历史还原栈**。
* 恢复状态（Undo/Redo）时，`HistoryManager` 会计算快照与当前后台数据的 Diff，并行执行后端删除或覆盖操作，最后通过原生 API 更新 ST 界面并发送 `zero-history-changed` 事件。

### 3. 工具库（Utils）与 SillyTavern 原生预设同步
* 每当 [preset-manager/manage.js](file:///d:/SillyTavern/public/scripts/extensions/third-party/Zero/preset-manager/manage.js) 导入了新预设或删除了现有预设时，它会调用 `utils.js` 中的 `refreshNativePresetManager()`。
* 该函数会穿透并寻找 SillyTavern 的下拉菜单并强行触发 `change`/`populate` 事件，保证用户在 Zero 面板中修改数据后，**SillyTavern 原生界面不需要手动刷新即可实时同步变化**。

### 4. 对照与缝合（Contrast & Stitch）到快捷编辑器（Editor）的跳转联动
* 在**对照面板**（`contrast.js`）或**缝合面板**（`stitch.js`）中进行深度阅读时，如果用户双击某个 Prompt 项目，或者点击特定编辑图标，系统会立刻异步加载 `editor.js` 的 `openQuickEditor()`。
* 编辑器会以遮罩弹窗形式弹出，并加载该 Prompt 块的实时内容。在编辑器中保存更改后，会同步触发差异检测和自查模块（`checker.js`），自动刷新主界面的高亮提示。

## 维护版更新

- **1.1.17**　修正长预设名导致的对照错位和搜索按钮重叠。对照分组默认收起，支持标题吸顶及全部展开或折叠。“其他预设”快照支持搜索、多选删除和整批撤销。迁移副本使用短名称，重名时自动编号。请保留最新迁移副本供下次更新。

- **1.1.16**　缝合迁移支持搜索、单条切换、跨页多选、反选和撤销。电脑用 Shift 连选，手机长按后点整行勾选。生成前核对副本内容，下次使用副本更新时核对上次的落点。对照、自查新增可选的“按分组”视图。改善首次打开、切页、右键和滚动响应。电脑缝合 A/B 两栏在空闲时分批准备条目，减少滚轮滚动时的停顿。手机新版缝合按需生成条目，原版缝合优先绘制可见区域。共享分组跟随酒馆条目位置，Zero 本地分组保留手动顺序。
- **1.1.15**　修复手机端下拉菜单打不开的问题。新旧缝合和其他页面、弹窗支持触屏选项列表，长列表可搜索。
- **1.1.14**　PC 首次打开并行加载界面与功能模块。大预设按可见范围补齐条目操作，保留分组、跨屏勾选、右键菜单及拖放。悬浮窗松手后记录最终位置。
- **1.1.13 本机试用**　移除 PC 正则页重复筛选框，调整弹窗宽度和下拉交互。
- **1.1.12 本机试用**　收窄 PC 对照详情弹窗，修复两侧条目选择器无法展开，支持搜索和键盘选择。
- **1.1.11 本机试用**　版本迁移加入无原稿智能识别和首次使用基准。未确认的推测项默认跳过，只生成新版副本。详见 [更新说明](UPDATE_NOTICE.md)。
- **1.1.10 本机试用**　优化 PC 对照长列表的首次加载和筛选，减少勾选和切页时的重复处理。
- **1.1.9 本机试用**　修复 PC 对照列表拖动滚动条时滑块偏移，统一预设选择菜单和下拉箭头。
- **1.1.8 本机试用**　两栏搜索与分组对齐，减轻首次切页负担。手机端支持跨预设勾选、查看落点及缝后开关。
- **1.1.7 本机试用**　按第三版调整桌面缝合列表、工具图标和悬停效果。编辑器默认宽度 540 像素，常用字段直接显示。
- **1.1.6 本机试用**　改善长列表点击、右键、拖拽和切页响应，修正外部主题导致的桌面勾选框偏移。
- **1.1.5 本机试用**　缝合可预选落点，管理页补齐条目组、复制和历史快照，设置新增恢复默认选项。
- **1.1.4 本机试用**　按第三版样例重排对照、自查和正则。新增手动关联、逐段高亮与试写命中统计，保留原有工具。

- **1.1.3 本机试用**　桌面新增右键操作、双向对照更新、问题清单和正则编辑。手机新增底部导航、可调分栏及缝合预览。详见 [更新公告](UPDATE_NOTICE.md)。

- **1.1.2 本机试用**　修复迁移选择框、文字裁切和应用快照后条目未刷新的问题，优化桌面长列表切页。

- **1.1.1 本机试用**　桌面新增分类设置和双栏工作区，窄窗也可直接切换六个主标签。打开设置，在左栏选择「窗口与尺寸」或「外观与导航」。

- **1.1.0 本机试用**　桌面版支持左右拖放缝合、版本迁移预览、整批正则迁移和分组预览。置顶时点窗口外逐层返回。详见[试用公告](UPDATE_NOTICE.md)。

- **1.0.14**　恢复条目页和缝合两栏的「未分组」，兼容 TT 当前分组与数字分组编号。切换功能页时复用未变动的列表，减少滚动时的重复读写。详见[更新公告](UPDATE_NOTICE.md)。
- **1.0.13**　修复组内缝合落到组外、缝合后列表回顶的问题。宽窗口下，展开目标预设即可左右对照操作。折叠正文和条目菜单按需加载，搜索只刷新正在筛选的一侧。详见[更新公告](UPDATE_NOTICE.md)。
- **1.0.12**：新旧条目分组都按 TT 预设条目位置显示，支持单条或多选就地新建。
- **1.0.11**：修复 TT 窄屏下新建、重命名分组等名称输入框越界；精简分组权限和启用数量的重复计算。
- **1.0.10**：缝合两侧与 QR 条目按相同的条目和分组顺序显示，无分组条目直接列出；精简快照工具栏，分组和迁移入口用文字标清。
- **1.0.9**：重排条目编辑的「查找替换」，更适合手机触控；快照仅保留普通快照，移除模型方案及其迁移入口。旧方案数据不会自动删除。
- **1.0.8**：修复从 QR 重开条目页时沿用旧顺序；以 TT 当前的条目顺序和分组为准，不修改预设。
- **1.0.7**：Zero 条目页按 TT 预设界面显示条目与共享分组，兼容导入预设中的数字字符串排序；Zero 本地置顶不再打乱共享组内顺序。搭配千机伞 0.1.56，各预设选择下拉可共用分组折叠状态。
- **1.0.6**：TT 原生「对话补全预设」显示 Zero 的整套预设分组；搭配千机伞 0.1.55 的下拉美化时保留分组、搜索和置顶。
- **1.0.5**：管理页新增整套预设分组、筛选和批量移动，移除分组不删除预设。Zero 的预设下拉框兼容千机伞美化，分组不修改原生预设文件或条目分组。
- **1.0.4**：条目页沿用原生预设顺序及千机伞分组顺序；未入组的条目直接显示，不另设「未分组」折叠。设置里的版本说明采用主题自适应的折叠卡片，修复窄屏背景图片地址框溢出。单条内容编辑新增按原文查找与替换，保存前只改草稿。
- **1.0.3**：修复魔法棒菜单中「预设管理」入口偏左的问题，跟随酒馆原生菜单和主题样式。
- **1.0.2**：开启千机伞 0.1.54 的预设分组后，可在 Zero 和千机伞双向编辑当前预设的分组和条目归属。已有共享分组优先；尚未共享的预设在 Zero 首次编辑时沿用 Zero 已有分组。折叠显示、Zero 独有分组模式和快照不参与同步。未启用联动时保留本地分组及共享只读显示。
- **1.0.1**：适配 TT 2.5.1 原生预设切换；修复快照可能套到错误预设，以及手机端快照名称输入框溢出；减少重复刷新。千机伞的预设分组在 Zero 自动只读显示，没有千机伞分组数据的预设可继续用 Zero 自带分组。
- **1.0.0**（原版）：预设对比、缝合、编辑、分组与快照管理。

原作者：Zero。维护与 TT 适配：kaelisvespera。原仓库：[cone97218-alt/Zero](https://github.com/cone97218-alt/Zero)。
