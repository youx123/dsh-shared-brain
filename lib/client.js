window.__ModuleLoader__.load({
	id: "dsh-shared-brain",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const react = require("react");
		const jsxRuntime = require("react/jsx-runtime");

		/** 字典命名空间。 */
		const NS = "sharedBrain";
		/** 设置页席位 id。 */
		const SECTION_ID = "shared-brain";
		/** 侧边栏席位 id。 */
		const DOCK_ID = "shared-brain-dock";
		/** 浮层席位 id。 */
		const OVERLAY_ID = "shared-brain-panel";
		/** 宿主接口（见 lib/bridge.js）。 */
		const STATUS_PATH = "/api/dsh-shared-brain/status";
		const MUTATE_PATH = "/api/dsh-shared-brain/mutate";
		const LEARN_PATH = "/api/dsh-shared-brain/learn";
		/** 记忆图谱：独立读取路由（节点多，不塞进 status 快照）。 */
		const GRAPH_PATH = "/api/dsh-shared-brain/graph";

		/**
		 * 会话 id 的短名：会话 id 一般是 `session-xxxx`，直接 slice(0, 8)
		 * 会截出「session-」，一屏全是同样的字，所以先去掉前缀再截。
		 */
		function shortSessionId(id) {
			const text = String(id == null ? "" : id);
			const stripped = text.indexOf("session-") === 0 ? text.slice("session-".length) : text;
			return stripped.slice(0, 8);
		}

		/**
		 * 会话 id 的「同一性」键：宿主里同一条会话可能被写成 `session-xxxx`
		 * 或裸 `xxxx`，比较是否勾选时必须先去掉前缀，否则用户勾了却显示没勾。
		 */
		function sessionIdKey(id) {
			const text = String(id == null ? "" : id).trim();
			return text.indexOf("session-") === 0 ? text.slice("session-".length) : text;
		}

		const zh = {
			nav: "共享大脑",
			title: "共享大脑",
			intro: "一个人设、一份记忆，跨所有会话共用。这里管理大脑的七个模块：记忆按性质分成底线、认知、情感、本能四类，各自带权重；声音决定「怎么说话」；网络与自动互动是能力开关。",
			loading: "读取中…",
			refresh: "刷新",
			saved: "已保存",
			failed: "操作失败",
			modulesTitle: "记忆模块",
			voiceTitle: "声音",
			capTitle: "能力开关",
			weightLabel: "权重",
			enabled: "已开启",
			disabled: "已关闭",
			enabledLabel: "点此关闭",
			disabledLabel: "点此开启",
			capSummary: "已开启",
			entries: "条",
			average: "平均权重",
			always: "常驻注入",
			boost: "召回加成",
			limit: "最多注入",
			never: "不会注入",
			tone: "语气",
			tonePlaceholder: "例如：傲娇 + 软萌",
			tics: "口头禅",
			ticsPlaceholder: "用逗号或换行分隔，例如：哼！，才、才不是……，嘿嘿",
			emoji: "表情",
			address: "自称",
			voiceNote: "声音与人设合并：这里改的是「怎么说」，人设本身在「大肥鱼」设置页里改。",
			networkTitle: "网络",
			networkNote: "开启后允许对外获取信息用于学习。默认关闭，避免擅自出网。",
			agentiveTitle: "自动互动",
			agentiveNote: "开启后允许主动行为（主动搭话、主动提醒）。默认关闭，避免擅自插嘴。",
			learningTitle: "自主学习",
			learningNote: "开启后每轮多问一次模型，把值得留的记成知识点。默认关闭：费调用，也费时间，开了才有额度限制。",
			knowledgeTitle: "读过的书",
			knowledgeNote: "这些是读书攒下的知识点，按书分组。召回时会单独给一块配额，不会被日常闲聊挤掉。",
			knowledgeLearnPlaceholder: "贴一个网页地址，抓下来学",
			knowledgeLearnButton: "学这个网页",
			knowledgeLearnBusy: "正在学…",
			knowledgeLearnDone: "学完了：提炼 {extracted} 条，入库 {added} 条。",
			knowledgeLearnPartial: "（原文共 {total} 字，这次分段读了前 {chunks} 块、{chars} 字；后面没读的可以再点一次。）",
			knowledgeLearnBadUrl: "要 http(s) 开头的网址。",
			knowledgeLearnTextPlaceholder: "或者把一段文字贴在这儿（不少于 40 字）",
			knowledgeLearnTextButton: "从这段文字里提炼",
			knowledgeLearnTooShort: "太短了，贴一段不少于 40 字的正文。",
			knowledgeLearnPastedSource: "手动贴入",
			knowledgeReviewButton: "看看该复习什么",
			knowledgeRetagButton: "给老条目补标签",
			knowledgeRetagBusy: "正在补…",
			knowledgeRetagDone: "给 {n} 条补了标签，下次召回会更好命中。",
			knowledgeRetagNone: "标签都齐了，不用补。",
			knowledgeReviewBusy: "正在翻…",
			knowledgeReviewEmpty: "没有要复习的：近 30 天要么刚更新过，要么被用过了。",
			knowledgeScopeSession: "只在当前会话",
			knowledgeScopeGlobal: "放回全局",
			knowledgeScopeSessionDone: "已限到当前会话，只在这次对话里用得上。",
			knowledgeScopeGlobalDone: "已放回全局，所有会话都能用。",
			healthDetailTitle: "体检明细",
			healthDetailDuplicates: "重复的条目（{n} 组，多余的那条用 remove <id> 删掉）：",
			healthDetailStale: "很久没动过的条目（{n} 条，超过 90 天）：",
			healthDetailDays: "天",
			healthDetailHint: "只读统计，不会替你删东西。",
			healthDetailNotes: "提醒",
			healthDetailJunk: "可清理的文件（{n} 个，共 {size}）：",
			healthDetailChats: "最近的对话轮次",
			healthDetailEvents: "最近发生的事",
			healthDetailBudget: "上一轮注入：原文 {a} 字，留下 {b} 字（砍掉 {n} 行）。",
			healthDetailEmpty: "这一项暂时没东西。",
			knowledgeAddButton: "存进知识库",
			knowledgeAddBusy: "正在存…",
			knowledgeAddEmpty: "书名和内容都要填。",
			knowledgeAddDone: "已存入 {n} 条。",
			knowledgeAddTitlePlaceholder: "书名或出处",
			knowledgeAddTextPlaceholder: "要记的内容（一行一条也行）",
			knowledgeEmpty: "还没有知识点：命令行 /shared-memory learn <网址> 可以抓一份材料学进来。",
			learningOnNote: "自主学习已开启：每轮会多问一次模型，按额度抽取知识点。",
			learningOffNote: "自主学习已关闭，不再额外调用模型。",
			proactiveTitle: "自动互动 · 定时主动",
			proactiveNote: "开启后，插件会按设定的间隔给活跃会话发一条「主动检查」的指令（followup 会唤醒会话，等于自己开新一轮）。所有会话都算，包括别的插件开的子会话。",
			proactiveInterval: "主动间隔",
			proactiveIntervalUnit: "分钟",
			proactiveIntervalHint: "这是基准间隔，实际每次触发会在 {min}~{max} 分钟之间随机浮动，不会固定在同一个点。",
			proactiveNextFire: "下次触发",
			proactiveIntervalApply: "保存间隔",
			proactiveNow: "立刻主动一次",
			proactiveRunning: "定时器运行中",
			proactiveStopped: "定时器未运行",
			proactiveFired: "已主动",
			proactiveSkipped: "跳过",
			proactiveTracking: "盯着",
			proactiveLastFired: "最近一次",
			proactiveNever: "还没主动过",
			proactiveStatusHint: "「立刻主动一次」会立刻给当前所有活跃会话（含别的插件开的）发一条检查指令，用来验证自动互动是不是真的在跑。",
			moodDriveTitle: "心情驱动",
			moodDriveNote: "开启后，自动互动会先看这个会话的心情再决定要不要说话：心情低落就更主动关心，心情高就分享进展，心情一般且刚聊过就安静待着。",
			moodDriveEnabled: "按心情说话",
			moodDriveDisabled: "不按心情（只按间隔）",
			moodDriveLow: "低落线",
			moodDriveHigh: "高涨线",
			moodDriveMaxPerDay: "每天最多",
			moodDriveMaxPerDayUnit: "次",
			moodDriveQuiet: "安静期",
			moodDriveQuietUnit: "分钟",
			moodDriveConcern: "低落时主动关心",
			moodDriveShare: "高涨时分享进展",
			moodDriveHint: "心情低于 {low} 算低落，高于 {high} 算高涨；一般的时候如果 {quiet} 分钟内刚说过就保持安静。",
			moodDriveApply: "保存心情设置",
			moodTitle: "情感 · 心情",
			moodNote: "开启后，每轮聊完会自己判断一次心情变化。变化够大才会说出来，说完就收住 —— 心情是底子，不是每轮都要表演。",
			moodEnabled: "开启心情",
			moodMode: "说法",
			moodModeOff: "不说",
			moodModeLabel: "只报情绪",
			moodModeEvent: "报情绪 + 发生的事",
			moodBase: "基线心情",
			moodBaseHint: "心情会慢慢回到这个值（越高越开心）。",
			moodDecay: "半衰期",
			moodDecayUnit: "小时",
			moodDecayHint: "情绪本身 90 分钟就淡下去；心情回到基线要更久。",
			moodConfidence: "可信度门槛",
			moodConfidenceHint: "判定结果低于这个可信度就只记在心里，不说出来。",
			moodPerDay: "每天最多说",
			moodPerDayUnit: "次",
			moodPerDayHint: "防止变成背景音。",
			moodSave: "保存心情配置",
			moodReset: "清空心情记录",
			moodResetAll: "清空全部心情",
			moodEmpty: "还没有心情记录。开启后聊几轮就会有了。",
			moodSessions: "有心情的会话",
			moodJudge: "判定",
			moodJudgements: "已判定",
			moodTimeline: "最近轨迹",
			moodReason: "最近一次",
			moodNoReason: "（没写理由）",
			moodDims: "情绪",
			clear: "清空该模块",
			clearAll: "清空全部记忆",
			confirmClear: "确认清空？",
			latestTitle: "最近的记忆",
			empty: "还没有记忆",
			manualTitle: "手动底线",
			manualNote: "底线不会自动生效：只有你自己钉在这里的条目，才会每次都强制注入。",
			manualPlaceholder: "写下一条不可协商的约束，例如：不要在没有确认前删除文件",
			manualAdd: "钉住这条底线",
			manualEmpty: "还没有钉住的底线",
			manualPinned: "已钉住",
			manualUnpin: "取消钉住",
			manualRemove: "删除",
			lifetimeTitle: "记忆寿命",
			lifetimePermanent: "永久",
			lifetimeTemporary: "临时",
			temporaryHint: "临时的记忆到期后自动消失（默认 24 小时）。",
			scopeTitle: "自动互动的生效范围",
			scopeAll: "全部会话",
			scopeSession: "指定会话",
			scopeHint: "选「指定会话」后，只有被勾选的会话里才允许主动行为。",
			scopeEmpty: "还没发现任何会话。先随便打开一个会话（或新建一个），这里的列表就会自己长出来。",
			scopeNoLive: "现在没有活跃会话。等有会话在运行时这里才会列出来；要看历史记录就点「显示全部会话」。",
			scopeCurrent: "当前",
			scopeLive: "开着",
			scopeHistory: "历史",
			scopeLiveCount: "个活跃",
			scopeOnlyLive: "只看活跃会话",
			scopeShowAll: "显示全部会话（含历史）",
			scopeHistoryNote: "（历史会话默认收起；勾选过的会话即使不在线也会照常显示，方便取消）",
			scopeManual: "手动填会话 ID",
			scopeManualAdd: "加入",
			scopeManualHint: "列表里找不到时，可以把会话 ID 直接粘进来。",
			scopeCount: "个会话",
			scopeRefresh: "刷新会话",
			scopeUnknown: "（已找不到这个会话）",
			personaAssigned: "已单独指定的会话",
			scopeSessions: "会话",
			personaTitle: "人设",
			personaSyncTitle: "养鱼插件同步",
			personaSyncOn: "已同步",
			personaSyncOff: "未同步",
			personaSyncNow: "立即同步",
			personaSyncWhaleName: "养鱼角色名",
			personaSyncWhaleNameEmpty: "（来自共享大脑人设名）",
			personaSyncWhaleOwner: "她怎么称呼你",
			personaSyncWhaleOwnerHint: "例如「主人」",
			personaSyncSave: "保存并同步",
			personaSyncHint: "切人设 / 改正文，两个养鱼插件都跟着变：dsh-persona-dafeiyu 镜像 {n} 条（当前 {current}）；dsh-bili-whale 的角色名 {name} · 自称 {self} · 人设 {bytes} 字",
			personaWhaleConfigBroken: "养鱼插件的配置文件读不懂（{reason}）。这次只更新了人设正文，没动它的配置 —— 免得把里面别的设置覆盖掉。文件：{file}",
			personaWhaleConfigNotJson: "不是合法的 JSON",
			personaWhaleConfigNotObject: "顶层不是对象",
			personaWhaleConfigPersonaShape: "persona 字段结构不对",
			personaWhaleConfigUnreadable: "文件读不出来",
			personaNote: "人设由共享大脑自己管理，不再依赖别的插件；切换后所有会话立刻生效，不用重启。",
			personaCurrent: "当前人设",
			personaUse: "启用",
			personaEdit: "编辑正文",
			personaNew: "新建人设",
			personaNewName: "新名字",
			personaNewBody: "写这个人设的正文",
			personaSave: "保存人设",
			personaDelete: "删除",
			personaBundled: "内置",
			personaCustom: "自定义",
			personaEmpty: "还没有人设",
			timeWindowTitle: "只在这些时段主动",
			windowOn: "时间窗已开",
			windowOff: "时间窗关闭",
			timeWindowHint: "开启后，只有在这个时间段内才会主动提建议；之外就只回应用户明确交代的事。格式 HH:MM。",
			emojiTitle: "表情包目录",
			emojiNote: "把表情丢进这个目录就够了：.txt 一行一个（或「名字: 表情」），图片（.png/.gif/.webp…）的文件名就是情绪名。本鱼会定时自己扫进来，不用一个个手动加。",
			emojiSemantic: "按心情挑表情",
			emojiSemanticOff: "不提表情",
			emojiSemanticAuto: "少量",
			emojiSemanticFrequent: "多一点",
			emojiSemanticHint: "开着的话，会按当前心情建议用哪几个表情（低落时自动避开热闹的），一轮最多 3 个。",
			emojiPacksTitle: "外部表情包（可选）",
			emojiPacksNone: "没有——不用装，内置的够用",
			emojiPacksDir: "外部包目录",
			emojiPacksRejected: "不合格的包（已跳过）",
			emojiPackProblem: "问题",
			emojiBuiltin: "内置表情包",
			emojiBuiltinNone: "内置表情包缺失（安装可能不完整）",
			remoteSyncTitle: "跨机同步",
			remoteSyncNote: "把记忆、人设、设置放到一个私有 Git 仓库，多台机器共用一个大脑。只同步全局条目（会话内的记忆不出本机），本机删掉的条目在别的机器上也会消失。",
			remoteSyncRepo: "仓库",
			remoteSyncRepoPlaceholder: "owner/name（建议私有仓库）",
			remoteSyncToken: "访问令牌",
			remoteSyncTokenHint: "只要这个仓库的读写权限；留空则沿用已保存的令牌",
			remoteSyncBranch: "分支",
			remoteSyncInterval: "同步间隔",
			remoteSyncIntervalUnit: "分钟",
			remoteSyncSave: "保存并同步",
			remoteSyncNow: "立即同步",
			remoteSyncStatus: "上次同步",
			remoteSyncNever: "还没同步过",
			remoteSyncEntries: "条全局记忆",
			remoteSyncDeleted: "条删除记录",
			remoteSyncDevice: "本机编号",
			remoteSyncTokenSaved: "（已保存）",
			remoteSyncTokenEnv: "（来自环境变量）",
			remoteSyncOff: "已关闭",
			remoteSyncOn: "已开启",
			remoteSyncBusy: "同步中…",
			remoteSyncBoundary: "同步边界",
			remoteSyncShared: "会同步到仓库",
			remoteSyncLocal: "只留在本机",
			remoteSyncBoundaryNote: "删除会跟着走：某台机器删掉的条目，其它机器同步后也会消失。",
			remoteSyncBoundaryToggle: "看看哪些东西会同步",

			emojiDirPlaceholder: "表情目录路径（留空用默认目录）",
			emojiSave: "保存目录",
			emojiAdd: "加一个表情",
			emojiName: "名字",
			emojiValue: "表情",
			emojiEmpty: "目录里还没有表情",
			emojiCount: "个表情",
			emojiDefaultDir: "默认目录",
			emojiDefault: "默认表情",
			emojiDefaultPlaceholder: "目录里挑不到合适的时用它，比如 🐟",
			emojiAuto: "自动加载",
			emojiAutoOn: "定时自动加载已开",
			emojiAutoOff: "定时自动加载已关",
			emojiAutoToggleOn: "关掉自动加载",
			emojiAutoToggleOff: "开启自动加载",
			emojiInterval: "间隔",
			emojiIntervalUnit: "分钟",
			emojiIntervalApply: "保存间隔",
			emojiRescan: "立即重扫",
			emojiScanned: "上次扫描",
			emojiNever: "还没扫过",
			emojiTextCount: "文字",
			emojiImageCount: "图片",
			emojiImageTag: "图",
			emojiChangeTitle: "最近变更",
			emojiAutoHint: "默认每 5 分钟扫一次目录，新丢进去的表情会自己长出来；关掉后只有点「立即重扫」才更新。",
			personaSession: "给某个会话单独指定",
			personaSessionNone: "不指定（跟随全局）",
			personaSessionHint: "选一个会话再选一个人设，就只有那个会话用人设；选「不指定」就回到全局。",
			personaSessionSave: "应用",
			personaSessionHidden: "个历史会话已收起",
			personaSessionCount: "个会话可选",
			searchFilterModule: "模块",
			searchFilterLifetime: "寿命",
			searchFilterPinned: "只看钉住的",
			searchFilterAll: "全部",
			scopeGlobal: "全局",
			scopeWorkspace: "仅工作区",
			scopeToggle: "作用域",

			speechTitle: "语音与唱歌",
			speechNote: "这些是给将来的语音 / 唱歌模块用的物理参数，不要念出来。",
			speechVoice: "音色 ID",
			speechVoiceIdPlaceholder: "例如：zh-CN-XiaoxiaoNeural",
			speechVoiceName: "音色名称",
			speechVoicePlaceholder: "例如：zh-CN-XiaoxiaoNeural",
			speechRate: "语速",
			speechPitch: "音调",
			speechVolume: "音量",
			speechSing: "唱法",
			speechSingStyle: "唱法风格",
			speechSingStylePlaceholder: "例如：轻哼",
			speechSingBpm: "速度 BPM",
			speechSingKey: "调性",
			speechSingKeyPlaceholder: "例如：C",
			speechSingEnabled: "允许唱歌",
			searchTitle: "搜索记忆",
			searchPlaceholder: "按关键词或标签搜记忆",
			searchButton: "搜索",
			searchEmpty: "没找到相关记忆",
			searchResult: "条结果",
			dockSummary: "大脑",
			dockOpen: "打开面板",
			dockFailed: "共享大脑读取失败",
			dockFailedHint: "请重启 DSH 后再试（插件刚被重启，服务端接口还没恢复）。",
			panelTitle: "共享大脑",
			panelHint: "在这里调模块权重、开关能力与改声音风格，改完立即生效。",
			close: "关闭",
			moduleLabels: {
				bottomline: "底线",
				cognition: "认知",
				emotion: "情感",
				instinct: "本能",
				voice: "声音",
				network: "网络",
				agentive: "自动互动",
			},
		};

		const en = {
			nav: "Shared Brain",
			title: "Shared Brain",
			intro: "One persona, one memory, shared across every session. The brain has seven modules: memories are split into bottom line, cognition, emotion and instinct, each with its own weight; voice decides how it speaks; network and agentive are capability switches.",
			loading: "Loading…",
			refresh: "Refresh",
			saved: "Saved",
			failed: "Action failed",
			modulesTitle: "Memory modules",
			voiceTitle: "Voice",
			capTitle: "Capability switches",
			weightLabel: "Weight",
			enabled: "On",
			disabled: "Off",
			enabledLabel: "click to turn off",
			disabledLabel: "click to turn on",
			capSummary: "on",
			entries: "items",
			average: "Avg weight",
			always: "Always injected",
			boost: "Recall boost",
			limit: "Max injected",
			never: "Never injected",
			tone: "Tone",
			tonePlaceholder: "e.g. playful and a little tsundere",
			tics: "Catchphrases",
			ticsPlaceholder: "Comma or newline separated, e.g. hmph, it's not for you,",
			emoji: "Emoji",
			address: "Self reference",
			voiceNote: "Voice is merged with the persona: this changes how it speaks, the persona itself is edited in the persona settings page.",
			networkTitle: "Network",
			networkNote: "Allow fetching outside information to learn. Off by default so it never goes out on its own.",
			agentiveTitle: "Agentive",
			agentiveNote: "Allow proactive behaviour (starting topics, reminders). Off by default so it never interrupts on its own.",
			learningTitle: "Self-learning",
			learningNote: "When on, one extra model call per turn extracts what is worth keeping as a knowledge item. Off by default: it costs calls and time; the daily quota only applies once it is on.",
			knowledgeTitle: "Books read",
			knowledgeNote: "Knowledge points gathered from reading, grouped by book. They get their own recall quota, so daily chatter cannot crowd them out.",
			knowledgeLearnPlaceholder: "Paste a page URL to learn from",
			knowledgeLearnButton: "Learn this page",
			knowledgeLearnBusy: "Learning…",
			knowledgeLearnDone: "Done: {extracted} extracted, {added} saved.",
			knowledgeLearnPartial: " (Read {chars} of {total} chars in {chunks} chunks; run it again for the rest.)",
			knowledgeLearnBadUrl: "Needs an http(s) URL.",
			knowledgeLearnTextPlaceholder: "Or paste some text here (40+ characters)",
			knowledgeLearnTextButton: "Learn from this text",
			knowledgeLearnTooShort: "Too short — paste at least 40 characters.",
			knowledgeLearnPastedSource: "Pasted text",
			knowledgeReviewButton: "What needs review",
			knowledgeRetagButton: "Tag old items",
			knowledgeRetagBusy: "Tagging…",
			knowledgeRetagDone: "Tagged {n} items — recall should match them better.",
			knowledgeRetagNone: "Tags are complete, nothing to add.",
			knowledgeReviewBusy: "Checking…",
			knowledgeReviewEmpty: "Nothing to review: everything was updated or used in the last 30 days.",
			knowledgeScopeSession: "This session only",
			knowledgeScopeGlobal: "Back to global",
			knowledgeScopeSessionDone: "Limited to this session — it will only come up in this conversation.",
			knowledgeScopeGlobalDone: "Back to global — every session can use it again.",
			healthDetailTitle: "Health details",
			healthDetailDuplicates: "Duplicate entries ({n} groups — remove the extra id):",
			healthDetailStale: "Entries not touched in a long while ({n} — older than 90 days):",
			healthDetailDays: "days",
			healthDetailHint: "Read-only counts; nothing is deleted for you.",
			healthDetailNotes: "Notices",
			healthDetailJunk: "Cleanable files ({n}, {size} total):",
			healthDetailChats: "Recent turns",
			healthDetailEvents: "Recent events",
			healthDetailBudget: "Last injection: {a} chars in, {b} kept ({n} lines dropped).",
			healthDetailEmpty: "Nothing here right now.",
			knowledgeAddButton: "Save to knowledge",
			knowledgeAddBusy: "Saving…",
			knowledgeAddEmpty: "Both a title and some text are needed.",
			knowledgeAddDone: "Saved {n} item(s).",
			knowledgeAddTitlePlaceholder: "Book or source",
			knowledgeAddTextPlaceholder: "What to remember (one per line works too)",
			knowledgeEmpty: "No knowledge points yet. Run /shared-memory learn <url> to pull in a material and extract from it.",
			learningOnNote: "Self-learning on: one extra model call per turn, subject to the daily quota.",
			learningOffNote: "Self-learning off. No extra model calls.",
			proactiveTitle: "Agentive · scheduled nudges",
			proactiveNote: "When on, the plugin sends a proactive check to live sessions on the interval you set (a followup wakes the session, so it starts a new turn by itself). Every session counts, including sessions other plugins opened.",
			proactiveInterval: "Nudge interval",
			proactiveIntervalUnit: "minutes",
			proactiveIntervalHint: "This is the base interval. Each actual nudge fires somewhere between {min} and {max} minutes, picked at random — never at a fixed point.",
			proactiveNextFire: "next nudge",
			proactiveIntervalApply: "Save interval",
			proactiveNow: "Nudge right now",
			proactiveRunning: "Timer running",
			proactiveStopped: "Timer not running",
			proactiveFired: "nudged",
			proactiveSkipped: "skipped",
			proactiveTracking: "watching",
			proactiveLastFired: "last nudge",
			proactiveNever: "never nudged yet",
			proactiveStatusHint: "\"Nudge right now\" sends a check to every live session immediately (including ones other plugins opened) so you can see whether the agentive loop really runs.",
			moodDriveTitle: "Mood-driven",
			moodDriveNote: "When on, the agentive loop reads the session mood before speaking: low mood means reaching out with care, a good mood means sharing progress, a flat mood after a recent chat means staying quiet.",
			moodDriveEnabled: "Speak by mood",
			moodDriveDisabled: "Interval only (ignore mood)",
			moodDriveLow: "Low",
			moodDriveHigh: "High",
			moodDriveMaxPerDay: "Max per day",
			moodDriveMaxPerDayUnit: "times",
			moodDriveQuiet: "Quiet period",
			moodDriveQuietUnit: "minutes",
			moodDriveConcern: "Reach out when low",
			moodDriveShare: "Share when happy",
			moodDriveHint: "Below {low} counts as low, above {high} counts as high. When it is flat, the agent stays quiet if it spoke within {quiet} minutes.",
			moodDriveApply: "Save mood settings",
			moodTitle: "Emotion · mood",
			moodNote: "When on, the agent judges its own mood once per turn. It only speaks up when the change is big enough, and then it stops — mood is a backdrop, not a performance.",
			moodEnabled: "Enable mood",
			moodMode: "How to speak",
			moodModeOff: "Say nothing",
			moodModeLabel: "Emotion only",
			moodModeEvent: "Emotion + what happened",
			moodBase: "Baseline mood",
			moodBaseHint: "Mood drifts back to this value (higher is better).",
			moodDecay: "Half-life",
			moodDecayUnit: "hours",
			moodDecayHint: "A single emotion fades in 90 minutes; mood takes longer to return to baseline.",
			moodConfidence: "Confidence gate",
			moodConfidenceHint: "Judgements below this confidence stay private.",
			moodPerDay: "Max per day",
			moodPerDayUnit: "times",
			moodPerDayHint: "Keeps mood from turning into background noise.",
			moodSave: "Save mood config",
			moodReset: "Clear this session's mood",
			moodResetAll: "Clear all moods",
			moodEmpty: "No mood records yet. Turn it on and chat for a few turns.",
			moodSessions: "Sessions with mood",
			moodJudge: "Judgements",
			moodJudgements: "judged",
			moodTimeline: "timeline",
			moodReason: "Latest",
			moodNoReason: "(no reason given)",
			moodDims: "Emotions",
			clear: "Clear module",
			clearAll: "Clear all memories",
			confirmClear: "Clear for sure?",
			latestTitle: "Recent memories",
			empty: "No memories yet",
			manualTitle: "Manual bottom line",
			manualNote: "The bottom line never applies on its own: only entries you pin here are forced into every prompt.",
			manualPlaceholder: "Write a non-negotiable rule, e.g. never delete files without confirmation",
			manualAdd: "Pin this rule",
			manualEmpty: "No pinned rules yet",
			manualPinned: "Pinned",
			manualUnpin: "Unpin",
			manualRemove: "Remove",
			lifetimeTitle: "Memory lifetime",
			lifetimePermanent: "Permanent",
			lifetimeTemporary: "Temporary",
			temporaryHint: "Temporary memories disappear when they expire (24 hours by default).",
			scopeTitle: "Agentive scope",
			scopeAll: "All sessions",
			scopeSession: "Selected sessions",
			scopeHint: "With \"Selected sessions\", proactive behaviour only happens inside the ticked sessions.",
			scopeEmpty: "No sessions found yet. Open or create one and this list will fill itself in.",
			scopeNoLive: "No live sessions right now. Sessions show up here while they are running; click \"Show all sessions\" to see history.",
			scopeCurrent: "current",
			scopeLive: "open",
			scopeHistory: "history",
			scopeLiveCount: "live",
			scopeOnlyLive: "Only live sessions",
			scopeShowAll: "Show all sessions (incl. history)",
			scopeHistoryNote: "(history is collapsed by default; ticked sessions stay visible so you can untick them)",
			scopeManual: "Paste a session id",
			scopeManualAdd: "Add",
			scopeManualHint: "If a session is not listed, paste its id here.",
			scopeCount: "sessions",
			scopeRefresh: "Refresh sessions",
			scopeUnknown: "(this session no longer exists)",
			personaAssigned: "Sessions with their own persona",
			scopeSessions: "Sessions",
			personaTitle: "Persona",
			personaSyncTitle: "Dafeiyu plugin sync",
			personaSyncOn: "Synced",
			personaSyncOff: "Not synced",
			personaSyncNow: "Sync now",
			personaSyncWhaleName: "Whale character name",
			personaSyncWhaleNameEmpty: "(from the shared persona name)",
			personaSyncWhaleOwner: "She calls you",
			personaSyncWhaleOwnerHint: "e.g. 主人",
			personaSyncSave: "Save and sync",
			personaSyncHint: "Switch or edit a persona and both dafeiyu plugins follow: dsh-persona-dafeiyu has {n} mirrored (current {current}); dsh-bili-whale name {name} · self-claim {self} · persona {bytes} chars",
			personaWhaleConfigBroken: "The bili-whale config cannot be understood ({reason}). Only the persona text was updated; its config was left untouched so nothing else gets overwritten. File: {file}",
			personaWhaleConfigNotJson: "not valid JSON",
			personaWhaleConfigNotObject: "top level is not an object",
			personaWhaleConfigPersonaShape: "the persona field has an unexpected shape",
			personaWhaleConfigUnreadable: "the file cannot be read",
			personaNote: "The shared brain owns the persona now — no other plugin needed. Switching applies to every session immediately, no restart.",
			personaCurrent: "Current persona",
			personaUse: "Activate",
			personaEdit: "Edit text",
			personaNew: "New persona",
			personaNewName: "New name",
			personaNewBody: "Write the persona text",
			personaSave: "Save persona",
			personaDelete: "Delete",
			personaBundled: "Bundled",
			personaCustom: "Custom",
			personaEmpty: "No persona yet",
			timeWindowTitle: "Only active in this window",
			windowOn: "Window on",
			windowOff: "Window off",
			timeWindowHint: "When on, proactivity only happens inside this range; outside it just answers what is asked. Format HH:MM.",
			emojiTitle: "Emoji folder",
			emojiNote: "Just drop files in this folder: .txt (one per line, or \"name: emoji\") and images (.png/.gif/.webp…, file name = mood name). The fish scans it on a timer — no manual adding.",
			emojiSemantic: "Pick emoji by mood",
			emojiSemanticOff: "off",
			emojiSemanticAuto: "a few",
			emojiSemanticFrequent: "more",
			emojiSemanticHint: "Suggests which emoji fit the current mood (low mood avoids lively ones), up to 3 per turn.",
			emojiPacksTitle: "Extra emoji packs (optional)",
			emojiPacksNone: "none — not needed, the built-in pack is enough",
			emojiPacksDir: "Extra pack folder",
			emojiPacksRejected: "Rejected packs (skipped)",
			emojiPackProblem: "problem",
			emojiBuiltin: "Built-in pack",
			emojiBuiltinNone: "Built-in emoji pack missing (installation may be incomplete)",
			remoteSyncTitle: "Cross-device sync",
			remoteSyncNote: "Keep memory, persona and settings in a private Git repo so several machines share one brain. Only global entries sync (session-scoped memory stays local), and entries deleted here disappear elsewhere.",
			remoteSyncRepo: "Repo",
			remoteSyncRepoPlaceholder: "owner/name (a private repo is recommended)",
			remoteSyncToken: "Access token",
			remoteSyncTokenHint: "Only needs read/write on this repo; leave blank to keep the saved token",
			remoteSyncBranch: "Branch",
			remoteSyncInterval: "Interval",
			remoteSyncIntervalUnit: "min",
			remoteSyncSave: "Save and sync",
			remoteSyncNow: "Sync now",
			remoteSyncStatus: "Last sync",
			remoteSyncNever: "never synced yet",
			remoteSyncEntries: "global entries",
			remoteSyncDeleted: "deletions",
			remoteSyncDevice: "This device",
			remoteSyncTokenSaved: " (saved)",
			remoteSyncTokenEnv: " (from env var)",
			remoteSyncOff: "off",
			remoteSyncOn: "on",
			remoteSyncBusy: "Syncing…",
			remoteSyncBoundary: "Sync boundary",
			remoteSyncShared: "Shared to the repo",
			remoteSyncLocal: "Stays on this machine",
			remoteSyncBoundaryNote: "Deletions travel too: an entry removed here disappears elsewhere after the next sync.",
			remoteSyncBoundaryToggle: "See what actually syncs",

			emojiDirPlaceholder: "Emoji folder path (empty = default)",
			emojiSave: "Save folder",
			emojiAdd: "Add emoji",
			emojiName: "Name",
			emojiValue: "Emoji",
			emojiEmpty: "No emoji in this folder yet",
			emojiCount: "emoji",
			emojiDefaultDir: "Default folder",
			emojiDefault: "Default emoji",
			emojiDefaultPlaceholder: "Used when nothing in the folder fits, e.g. 🐟",
			emojiAuto: "Auto load",
			emojiAutoOn: "Timed auto-load is on",
			emojiAutoOff: "Timed auto-load is off",
			emojiAutoToggleOn: "Turn auto-load off",
			emojiAutoToggleOff: "Turn auto-load on",
			emojiInterval: "Every",
			emojiIntervalUnit: "min",
			emojiIntervalApply: "Save interval",
			emojiRescan: "Rescan now",
			emojiScanned: "Last scan",
			emojiNever: "not scanned yet",
			emojiTextCount: "text",
			emojiImageCount: "images",
			emojiImageTag: "img",
			emojiChangeTitle: "Recent changes",
			emojiAutoHint: "Scans the folder every 5 minutes by default, so new files show up on their own; turn it off to update only on \"Rescan now\".",
			personaSession: "Override for one session",
			personaSessionNone: "No override (follow global)",
			personaSessionHint: "Pick a session and a persona; only that session uses it. Pick \"no override\" to go back to global.",
			personaSessionSave: "Apply",
			personaSessionHidden: "history sessions hidden",
			personaSessionCount: "sessions available",
			searchFilterModule: "Module",
			searchFilterLifetime: "Lifetime",
			searchFilterPinned: "Pinned only",
			searchFilterAll: "All",
			scopeGlobal: "Global",
			scopeWorkspace: "Workspace only",
			scopeToggle: "Scope",

			speechTitle: "Voice & singing",
			speechNote: "Physical parameters for the future voice / singing module. Do not read them out.",
			speechVoice: "Voice ID",
			speechVoiceIdPlaceholder: "e.g. zh-CN-XiaoxiaoNeural",
			speechVoiceName: "Voice name",
			speechVoicePlaceholder: "e.g. zh-CN-XiaoxiaoNeural",
			speechRate: "Rate",
			speechPitch: "Pitch",
			speechVolume: "Volume",
			speechSing: "Singing",
			speechSingStyle: "Sing style",
			speechSingStylePlaceholder: "e.g. soft hum",
			speechSingBpm: "Tempo BPM",
			speechSingKey: "Key",
			speechSingKeyPlaceholder: "e.g. C",
			speechSingEnabled: "Allow singing",
			searchTitle: "Search memories",
			searchPlaceholder: "Search memories by text or tag",
			searchButton: "Search",
			searchEmpty: "No matching memory",
			searchResult: "results",
			dockSummary: "Brain",
			dockOpen: "Open panel",
			dockFailed: "Failed to read shared brain",
			dockFailedHint: "Restart DSH and try again (the plugin was just restarted and its API is not back yet).",
			panelTitle: "Shared Brain",
			panelHint: "Adjust module weights, toggle capabilities and tune the voice. Changes apply immediately.",
			close: "Close",
			moduleLabels: {
				bottomline: "Bottom line",
				cognition: "Cognition",
				emotion: "Emotion",
				instinct: "Instinct",
				voice: "Voice",
				network: "Network",
				agentive: "Agentive",
			},
		};

		const styles = {
			section: {
				display: "flex",
				flexDirection: "column",
				gap: "12px",
				maxWidth: "760px",
				color: "var(--dsw-alias-label-primary)",
			},
			heading: { margin: 0, fontSize: "18px", fontWeight: 600 },
			subHeading: { margin: "6px 0 0", fontSize: "15px", fontWeight: 600 },
			intro: { margin: 0, fontSize: "13px", color: "var(--dsw-alias-label-tertiary)" },
			hint: { margin: 0, fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
			hintWarn: { margin: 0, fontSize: "12px", color: "var(--dsw-alias-label-warning, #b26a00)", lineHeight: 1.5 },
			card: {
				display: "flex",
				flexDirection: "column",
				gap: "10px",
				padding: "14px 16px",
				border: "1px solid var(--dsw-alias-border-l2)",
				borderRadius: "10px",
				fontSize: "13px",
			},
			actionRow: {
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				gap: "10px",
			},
			boundaryBox: {
				padding: 12,
				borderRadius: 10,
				border: "1px solid var(--dsw-alias-state-border-default, rgba(127, 127, 127, 0.25))",
				display: "grid",
				gap: 8,
			},
			boundaryHead: {
				fontSize: 12,
				fontWeight: 600,
				margin: 0,
			},
			boundaryList: {
				margin: 0,
				paddingLeft: 18,
				display: "grid",
				gap: 4,
			},
			boundaryItem: {
				display: "grid",
				gridTemplateColumns: "minmax(88px, auto) minmax(0, 1fr)",
				gap: 8,
				alignItems: "baseline",
			},
			boundaryLabel: {
				fontSize: 12,
				fontWeight: 600,
			},
			syncFieldRow: {
				display: "grid",
				gridTemplateColumns: "auto minmax(88px, 150px) auto minmax(72px, 110px) auto",
				alignItems: "center",
				gap: "10px",
			},
			buttonPrimary: {
				font: "inherit",
				fontSize: "12px",
				padding: "4px 12px",
				borderRadius: "8px",
				border: "1px solid transparent",
				background: "var(--dsw-alias-state-business-primary, #4b7bec)",
				color: "#fff",
				cursor: "pointer",
			},
			moduleRow: {
				display: "grid",
				gridTemplateColumns: "minmax(72px, auto) minmax(0, 1fr) auto",
				alignItems: "center",
				gap: "10px",
			},
			moduleName: { fontWeight: 600 },
			moduleMeta: { fontSize: "11px", color: "var(--dsw-alias-label-tertiary)" },
			badge: {
				fontSize: "11px",
				padding: "1px 7px",
				borderRadius: "999px",
				border: "1px solid var(--dsw-alias-border-l2)",
				color: "var(--dsw-alias-label-tertiary)",
			},
			badgeOn: {
				fontSize: "11px",
				padding: "1px 7px",
				borderRadius: "999px",
				border: "1px solid var(--dsw-alias-border-l2)",
				color: "var(--dsw-alias-state-business-primary, #4b7bec)",
			},
			slider: { width: "100%", accentColor: "var(--dsw-alias-state-business-primary, #4b7bec)" },
			weightValue: { fontSize: "12px", fontVariantNumeric: "tabular-nums", minWidth: "34px", textAlign: "right" },
			button: {
				font: "inherit",
				fontSize: "12px",
				padding: "4px 10px",
				borderRadius: "8px",
				border: "1px solid var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "inherit",
				cursor: "pointer",
			},
			primaryButton: {
				font: "inherit",
				fontSize: "12px",
				padding: "4px 10px",
				borderRadius: "8px",
				border: "1px solid transparent",
				background: "var(--dsw-alias-state-business-primary, #4b7bec)",
				color: "#fff",
				cursor: "pointer",
			},
			dangerButton: {
				font: "inherit",
				fontSize: "12px",
				padding: "4px 10px",
				borderRadius: "8px",
				border: "1px solid var(--dsw-alias-border-danger, #d14343)",
				background: "transparent",
				color: "var(--dsw-alias-label-danger, #d14343)",
				cursor: "pointer",
			},
			input: {
				font: "inherit",
				fontSize: "13px",
				padding: "6px 10px",
				borderRadius: "8px",
				border: "1px solid var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "inherit",
				width: "100%",
				boxSizing: "border-box",
			},
			textarea: {
				font: "inherit",
				fontSize: "12px",
				lineHeight: 1.6,
				padding: "10px 12px",
				borderRadius: "10px",
				border: "1px solid var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "inherit",
				width: "100%",
				minHeight: "70px",
				resize: "vertical",
				boxSizing: "border-box",
			},
			field: { display: "flex", flexDirection: "column", gap: "4px" },
			fieldLabel: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
			select: {
				font: "inherit",
				fontSize: "12px",
				padding: "3px 8px",
				borderRadius: "6px",
				border: "1px solid var(--dsw-alias-label-tertiary, #ccc)",
				background: "transparent",
				color: "inherit",
			},
			toggle: {
				font: "inherit",
				fontSize: "12px",
				padding: "3px 10px",
				borderRadius: "999px",
				border: "1px solid var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "inherit",
				cursor: "pointer",
				whiteSpace: "nowrap",
			},
			toggleOn: {
				font: "inherit",
				fontSize: "12px",
				padding: "3px 10px",
				borderRadius: "999px",
				border: "1px solid transparent",
				background: "var(--dsw-alias-state-business-primary, #4b7bec)",
				color: "#fff",
				cursor: "pointer",
				whiteSpace: "nowrap",
			},
			// 关闭态：虚线描边 + 透明底 —— 跟开启态的实心填色一眼能分开，
			// 也不靠颜色（色弱也能看出圆点是空心的）
			toggleOff: {
				font: "inherit",
				fontSize: "12px",
				padding: "3px 10px",
				borderRadius: "999px",
				border: "1px dashed var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "inherit",
				opacity: 0.75,
				cursor: "pointer",
				whiteSpace: "nowrap",
			},
			cardHead: {
				display: "flex",
				alignItems: "baseline",
				justifyContent: "space-between",
				gap: "8px",
			},
			cardHeadNote: {
				fontSize: "11px",
				opacity: 0.7,
				whiteSpace: "nowrap",
			},
			list: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "6px" },
			row: {
				display: "flex",
				alignItems: "center",
				gap: "8px",
				padding: "8px 10px",
				border: "1px solid var(--dsw-alias-border-l2)",
				borderRadius: "10px",
				fontSize: "12px",
			},
			rowText: { flex: "1 1 auto", minWidth: 0, wordBreak: "break-word" },
			messageOk: { margin: 0, fontSize: "12px", color: "var(--dsw-alias-state-success, #2e9e5b)" },
			messageError: { margin: 0, fontSize: "12px", color: "var(--dsw-alias-label-danger, #d14343)" },
			// 侧边栏（输入框上方的小条）
			dock: {
				display: "flex",
				alignItems: "center",
				flexWrap: "wrap",
				gap: "6px",
				fontSize: "11px",
				color: "var(--dsw-alias-label-tertiary)",
			},
			dockHint: {
				fontSize: "11px",
				color: "var(--dsw-alias-label-danger, #d14343)",
				maxWidth: "100%",
			},
			dockChip: {
				font: "inherit",
				fontSize: "11px",
				padding: "1px 8px",
				borderRadius: "999px",
				border: "1px solid var(--dsw-alias-border-l2)",
				background: "transparent",
				color: "var(--dsw-alias-label-primary)",
				cursor: "pointer",
			},
			// 浮层面板
			modalBackdrop: {
				position: "fixed",
				inset: "0",
				zIndex: 1000,
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				padding: "24px",
				background: "rgba(0, 0, 0, 0.35)",
			},
			modalPanel: {
				width: "min(520px, 100%)",
				maxHeight: "min(80vh, 640px)",
				overflowY: "auto",
				padding: "16px",
				borderRadius: "14px",
				background: "var(--dsw-alias-bg-layer, #fff)",
				color: "var(--dsw-alias-label-primary, #111)",
				boxShadow: "0 12px 40px rgba(0, 0, 0, 0.28)",
				display: "flex",
				flexDirection: "column",
				gap: "10px",
			},
			modalHeading: { margin: 0, fontSize: "14px", fontWeight: 600 },
			searchRow: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: "8px", alignItems: "center" },
				chipRow: { display: "flex", flexWrap: "wrap", gap: "6px" },
				inline: { display: "flex", flexDirection: "column", gap: "4px", minWidth: "0" },
		};

		/**
		 * 宿主接口报错时的说法。
		 *
		 * 404 不是"请求写错了"，而是"插件的服务端那一半没在跑"：
		 * 在插件市场里把插件关掉再打开，市场会先热卸载（路由被摘掉），
		 * 再启用时却只改配置文件、不重建热挂载实例，于是路由永远不回来，
		 * 直到 DSH 重启。这种情况下要告诉用户去重启，而不是甩一句
		 * "HTTP 404"。
		 */
		function describeHttpError(status) {
			if (status === 404) {
				return "插件服务端没有响应（HTTP 404）。这通常是因为在插件市场里关掉又打开了本插件——请重启 DSH（或 DeepSeek Harness）后再试。";
			}
			if (status === 401 || status === 403) {
				return `接口拒绝了这次请求（HTTP ${status}）。请刷新页面后重试。`;
			}
			return `HTTP ${status}`;
		}

		/** 读一次状态。 */
		function fetchStatus() {
			if (typeof fetch !== "function") return Promise.reject(new Error("fetch unavailable"));
			return fetch(STATUS_PATH, { headers: { accept: "application/json" } }).then((response) => {
				if (!response.ok) throw new Error(describeHttpError(response.status));
				return response.json().then((body) => {
					if (!body || body.ok !== true) throw new Error((body && body.error) || "malformed payload");
					return body.value;
				});
			});
		}

		/** 提交一次变更。 */
		function postMutate(payload) {
			if (typeof fetch !== "function") return Promise.reject(new Error("fetch unavailable"));
			return fetch(MUTATE_PATH, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(payload),
			}).then((response) => {
				// 先看状态码再读 body：404 的响应体多半是空的，
				// 直接 response.json() 会抛 "Unexpected end of JSON input"，
				// 把真正有用的 HTTP 404 盖掉。
				if (!response.ok) throw new Error(describeHttpError(response.status));
				return response.json().then((body) => {
					if (!body || body.ok !== true) throw new Error((body && body.error) || "request rejected");
					return body.value;
				});
			});
		}

		/**
		 * 让插件去学一个网页（2026-11-11）。
		 * 这条不走 mutate：抓网页 + 提炼要几十秒，让 mutate 卡着不合适，
		 * 而且 /learn 本来就是独立路由。超时给足 90 秒，别把长页面掐断。
		 */
		// 2026-11-11：payload 既可以是 { url } 也可以是 { text, source } ——
		// 服务端的 /learn 本来就两种都收，界面上贴一段正文不用联网也能提炼。
		function postLearn(payload) {
			if (typeof fetch !== "function") return Promise.reject(new Error("fetch unavailable"));
			const body = payload && typeof payload === "object" ? payload : { url: String(payload ?? "") };
			const controller = typeof AbortController === "function" ? new AbortController() : null;
			const timer = controller ? setTimeout(() => controller.abort(), 90 * 1000) : null;
			return fetch(LEARN_PATH, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
				...(controller ? { signal: controller.signal } : {}),
			}).then((response) => {
				if (!response.ok) throw new Error(describeHttpError(response.status));
				return response.json();
			}).then((body) => {
				if (!body || body.ok !== true) throw new Error((body && body.error) || "learning failed");
				return body;
			}).finally(() => {
				if (timer) clearTimeout(timer);
			});
		}

		/** 读取记忆图谱（独立路由：节点多，不塞进 status 快照）。 */
		function fetchGraph(rebuild) {
			if (typeof fetch !== "function") return Promise.reject(new Error("fetch unavailable"));
			const url = rebuild === true ? GRAPH_PATH + "?rebuild=1" : GRAPH_PATH;
			return fetch(url, { headers: { accept: "application/json" } }).then((response) => {
				if (!response.ok) throw new Error(describeHttpError(response.status));
				return response.json().then((body) => {
					if (!body || body.ok !== true) throw new Error((body && body.error) || "malformed payload");
					return body.value;
				});
			});
		}

		/** 模块 id → 本地化名字。 */
		function labelOf(t, id, labels) {
			const fromDict = t(`moduleLabels.${id}`);
			if (typeof fromDict === "string" && fromDict.length > 0 && fromDict !== `moduleLabels.${id}`) return fromDict;
			if (labels && typeof labels[id] === "string") return labels[id];
			return id;
		}

		/**
		 * 一条记忆模块的卡片：名字、计数、权重滑杆、启停开关。
		 */
		function ModuleCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const module = props.module;
			const id = props.id;
			const label = labelOf(t, id, props.labels);
			const profile = props.profiles ? props.profiles[id] : undefined;
			const onWeight = typeof props.onWeight === "function" ? props.onWeight : () => {};
			const onToggle = typeof props.onToggle === "function" ? props.onToggle : () => {};
			const onClear = typeof props.onClear === "function" ? props.onClear : () => {};

			const meta = [];
			meta.push(`${module.count} ${t("entries")}`);
			if (typeof module.avgWeight === "number" && module.count > 0) {
				meta.push(`${t("average")} ${module.avgWeight.toFixed(2)}`);
			}
			if (profile && profile.always) meta.push(t("always"));
			else if (profile && profile.boost) meta.push(`${t("boost")} +${profile.boost.toFixed(1)}`);
			if (profile && profile.limit > 0) meta.push(`${t("limit")} ${profile.limit}`);

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("div", { style: styles.moduleName, children: label }, "module-name-" + id),
					jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
						jsxRuntime.jsx("div", { children: meta.join(" · ") }, "module-meta-text-" + id),
						jsxRuntime.jsx("input", {
							type: "range",
							min: 0,
							max: 1,
							step: 0.05,
							value: module.weight,
							style: styles.slider,
							disabled: props.busy === true,
							onChange: (event) => onWeight(id, Number(event && event.target ? event.target.value : 0)),
						}, "module-slider-" + id),
					] }, "module-meta-" + id),
					jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
						jsxRuntime.jsx("span", { style: styles.weightValue, children: Number(module.weight ?? 0).toFixed(2) }, "module-weight-" + id),
						jsxRuntime.jsx("button", {
							type: "button",
							style: module.enabled ? styles.toggleOn : styles.toggle,
							disabled: props.busy === true,
							onClick: () => onToggle(id, !module.enabled),
							title: module.enabled ? t("enabledLabel") : t("disabledLabel"),
							"aria-pressed": module.enabled ? "true" : "false",
							children: (module.enabled ? "● " : "○ ") + (module.enabled ? t("enabled") : t("disabled")),
						}, "module-toggle-" + id),
					] }, "module-actions-" + id),
				] }, "module-row-" + id),
				// 2026-11-12：知识库、自主学习这两个模块的天桥字段跟别的模块不一样
				// （只有 books / count，没有 top），以前这里直接 module.top.map，
				// 只要有一个模块缺 top 就抛 TypeError，整块设置页跟着白掉。
				module.count > 0 && Array.isArray(module.top) && module.top.length > 0
					? jsxRuntime.jsx("div", { style: styles.moduleMeta, children: module.top.map((item) => item.text).join(" / ") }, "module-top-" + id)
					: null,
				// 2026-11-11：自动互动「开了却不说话」时把原因写在卡片里，
				// 别让人对着一个绿色开关猜一晚上。
				module.hint && module.hint.text
					? jsxRuntime.jsx("div", {
						style: module.hint.level === "warn" ? { ...styles.moduleMeta, color: "#c0392b" } : styles.moduleMeta,
						children: module.hint.text,
					}, "module-hint-" + id)
					: null,
				module.count > 0 && props.canClear === true
					? jsxRuntime.jsx("div", { children: jsxRuntime.jsx("button", {
						type: "button",
						style: styles.dangerButton,
						disabled: props.busy === true,
						onClick: () => onClear(id),
						children: props.pendingClear === id ? t("confirmClear") : t("clear"),
					}, "module-clear-" + id) }, "module-clear-wrap-" + id)
					: null,
			] }, "module-" + id);
		}

				/**
		 * 记忆体检明细：重复的条目、很久没动过的条目。
		 * 以前这些明细只有命令行 /shared-memory check 看得到，设置页只有一个
		 * 「重复 3 组」的数字 —— 知道了也不知道该删哪一条。
		 */
		function HealthDetailCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const snapshot = props.snapshot || {};
			const health = snapshot.health || props.health || {};
			const dupes = Array.isArray(health.duplicateGroups) ? health.duplicateGroups : [];
			const stale = Array.isArray(health.staleList) ? health.staleList : [];
			const notes = Array.isArray(health.notes) ? health.notes : [];
			const junkGroups = health.junk && Array.isArray(health.junk.groups) ? health.junk.groups : [];
			const chats = Array.isArray(snapshot.chats) ? snapshot.chats : [];
			const events = Array.isArray(snapshot.events) ? snapshot.events : [];
			const trim = snapshot.injectTrim || null;
			const hasAny = dupes.length > 0 || stale.length > 0 || notes.length > 0 || junkGroups.length > 0
				|| chats.length > 0 || events.length > 0 || Boolean(trim);
			if (!hasAny) return null;
			const tmpl = (key, map) => {
				let raw = String(t(key));
				for (const k of Object.keys(map || {})) raw = raw.split("{" + k + "}").join(String(map[k] ?? 0));
				return raw;
			};
			const fill = (key, value) => tmpl(key, { n: value });
			const fmtBytes = (bytes) => {
				const n = Number(bytes) || 0;
				if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " MB";
				if (n >= 1024) return Math.round(n / 1024) + " KB";
				return n + " B";
			};
			const when = (at) => {
				const ts = Number(at) || 0;
				if (!ts) return "";
				try {
					return new Date(ts).toLocaleString();
				} catch (error) {
					return "";
				}
			};
			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("healthDetailTitle") }, "health-detail-title"),
				notes.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: t("healthDetailNotes") }, "health-detail-notes-title"),
					jsxRuntime.jsx("ul", { style: styles.list, children: notes.map((n, i) => jsxRuntime.jsx("li", { style: styles.row, children: String(n) }, "health-detail-note-" + i)) }, "health-detail-notes-list"),
				] }, "health-detail-notes") : null,
				trim ? jsxRuntime.jsx("div", { style: styles.hint, children: tmpl("healthDetailBudget", { a: trim.originalChars ?? 0, b: trim.keptChars ?? 0, n: trim.droppedLines ?? 0 }) }, "health-detail-budget") : null,
				dupes.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: fill("healthDetailDuplicates", dupes.length) }, "health-detail-dup-title"),
					jsxRuntime.jsxs("ul", { style: styles.list, children: dupes.map((d, i) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { children: String(d.module || "") + "｜" + String(d.text || "").slice(0, 40) }, "health-detail-dup-text-" + i),
						jsxRuntime.jsx("span", { style: styles.hint, children: (d.ids || []).join("  ") }, "health-detail-dup-ids-" + i),
					] }, "health-detail-dup-row-" + i)) }, "health-detail-dup-list"),
				] }, "health-detail-dupes") : null,
				stale.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: fill("healthDetailStale", stale.length) }, "health-detail-stale-title"),
					jsxRuntime.jsxs("ul", { style: styles.list, children: stale.map((s, i) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { children: String(s.module || "") + "｜" + String(s.days ?? 0) + " " + String(t("healthDetailDays")) + "｜" + String(s.text || "").slice(0, 40) }, "health-detail-stale-text-" + i),
						jsxRuntime.jsx("span", { style: styles.hint, children: String(s.id || "") }, "health-detail-stale-id-" + i),
					] }, "health-detail-stale-row-" + i)) }, "health-detail-stale-list"),
				] }, "health-detail-stales") : null,
				junkGroups.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: tmpl("healthDetailJunk", { n: Number(health.junk && health.junk.total) || 0, size: fmtBytes(health.junk && health.junk.totalBytes) }) }, "health-detail-junk-title"),
					jsxRuntime.jsxs("ul", { style: styles.list, children: junkGroups.map((g, i) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { children: String(g.label || g.kind || "") }, "health-detail-junk-label-" + i),
						jsxRuntime.jsx("span", { style: styles.hint, children: String(g.count ?? 0) + " 个｜" + fmtBytes(g.bytes) }, "health-detail-junk-meta-" + i),
					] }, "health-detail-junk-row-" + i)) }, "health-detail-junk-list"),
				] }, "health-detail-junk") : null,
				chats.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: t("healthDetailChats") }, "health-detail-chats-title"),
					jsxRuntime.jsxs("ul", { style: styles.list, children: chats.map((c, i) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { children: String(c.kind || c.role || "") + "｜" + String(c.text || "").slice(0, 60) }, "health-detail-chat-text-" + i),
						jsxRuntime.jsx("span", { style: styles.hint, children: when(c.at) }, "health-detail-chat-at-" + i),
					] }, "health-detail-chat-row-" + i)) }, "health-detail-chat-list"),
				] }, "health-detail-chats") : null,
				events.length > 0 ? jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
					jsxRuntime.jsx("div", { children: t("healthDetailEvents") }, "health-detail-events-title"),
					jsxRuntime.jsxs("ul", { style: styles.list, children: events.map((e, i) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { children: String(e.kind || "") + "｜" + String(e.text || "").slice(0, 60) }, "health-detail-event-text-" + i),
						jsxRuntime.jsx("span", { style: styles.hint, children: when(e.at) }, "health-detail-event-at-" + i),
					] }, "health-detail-event-row-" + i)) }, "health-detail-event-list"),
				] }, "health-detail-events") : null,
				jsxRuntime.jsx("div", { style: styles.hint, children: t("healthDetailHint") }, "health-detail-hint"),
			] }, "health-detail-card");
		}
/**
		 * 声音卡片：语气、口头禅、表情、自称。
		 */
		function VoiceCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const voice = props.voice;
			const style = voice.style || {};
			const busy = props.busy === true;
			const onSave = typeof props.onSave === "function" ? props.onSave : () => {};

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("voiceTitle") }, "voice-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("voiceNote") }, "voice-note"),
				jsxRuntime.jsxs("label", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("tone") }, "voice-tone-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: style.tone || "",
						placeholder: t("tonePlaceholder"),
						disabled: busy,
						onChange: (event) => onSave({ tone: event && event.target ? event.target.value : "" }, false),
					}, "voice-tone-input"),
				] }, "voice-tone-field"),
				jsxRuntime.jsxs("label", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("tics") }, "voice-tics-label"),
					jsxRuntime.jsx("textarea", {
						style: styles.textarea,
						value: Array.isArray(style.tics) ? style.tics.join("\\n") : "",
						placeholder: t("ticsPlaceholder"),
						disabled: busy,
						onChange: (event) => onSave({ tics: (event && event.target ? event.target.value : "").split(/[\\n,，]/).map((s) => s.trim()).filter((s) => s.length > 0) }, false),
					}, "voice-tics-input"),
				] }, "voice-tics-field"),
				jsxRuntime.jsxs("label", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("address") }, "voice-address-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: style.address || "",
						disabled: busy,
						onChange: (event) => onSave({ address: event && event.target ? event.target.value : "" }, false),
					}, "voice-address-input"),
				] }, "voice-address-field"),
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.primaryButton,
					disabled: busy,
					onClick: () => onSave({}, true),
					children: t("saved"),
				}, "voice-save"),
			] }, "voice-card");
		}

		/**
		 * 能力开关卡片：网络、自动互动。
		 */
		function CapabilityCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const modules = props.modules || {};
			const busy = props.busy === true;
			const onToggle = typeof props.onToggle === "function" ? props.onToggle : () => {};
			const entries = [
				{ id: "network", title: t("networkTitle"), note: t("networkNote") },
				{ id: "agentive", title: t("agentiveTitle"), note: t("agentiveNote") },
				{ id: "learning", title: t("learningTitle"), note: t("learningNote") },
			];
			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsxs("div", { style: styles.cardHead, children: [
					jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("capTitle") }, "cap-heading"),
					jsxRuntime.jsx("span", { style: styles.cardHeadNote, children: t("capSummary") + " " + entries.filter((entry) => (modules[entry.id] || {}).enabled).length + " / " + entries.length }, "cap-summary"),
				] }, "cap-head"),
				jsxRuntime.jsxs("div", { style: styles.list, children: entries.map((entry) => {
					const module = modules[entry.id] || { enabled: false, count: 0 };
					return jsxRuntime.jsxs("div", { style: styles.row, children: [
						jsxRuntime.jsxs("div", { style: styles.rowText, children: [
							jsxRuntime.jsx("div", { style: styles.moduleName, children: entry.title }, "cap-title-" + entry.id),
							jsxRuntime.jsx("div", { style: styles.moduleMeta, children: entry.note }, "cap-note-" + entry.id),
						] }, "cap-text-" + entry.id),
						jsxRuntime.jsx("button", {
							type: "button",
							// 开启态：实心圆 + 填色；关闭态：空心圆 + 描边。
							// 文字直接写「当前状态 · 点它会怎样」，不让人猜。
							style: module.enabled ? styles.toggleOn : styles.toggleOff,
							disabled: busy,
							title: module.enabled ? t("enabledLabel") : t("disabledLabel"),
							"aria-pressed": module.enabled ? "true" : "false",
							onClick: () => onToggle(entry.id, !module.enabled),
							children: (module.enabled ? "● " : "○ ") + (module.enabled ? t("enabled") : t("disabled")),
						}, "cap-toggle-" + entry.id),
					] }, "cap-row-" + entry.id);
				}) }, "cap-list"),
			] }, "cap-card");
		}

		/**
		 * 读过的书：只读统计，数据来自快照的 modules.knowledge.books。
		 * 以前知识库只活在命令行里，界面上看不见「到底读过几本、各多少条」。
		 */
		function KnowledgeCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const knowledge = (props.modules || {}).knowledge || { count: 0, books: [], bookTotal: 0 };
			const books = Array.isArray(knowledge.books) ? knowledge.books : [];
			// 2026-11-11：补上「学一个网页」的入口 —— 以前只有命令行和 HTTP 接口能用。
			const [learnUrl, setLearnUrl] = react.useState("");
			const [learnText, setLearnText] = react.useState("");
			const [learnBusy, setLearnBusy] = react.useState(false);
			const [learnNote, setLearnNote] = react.useState(null);
			const [learnOk, setLearnOk] = react.useState(false);
			// 复习队列：只读一遍，别用 run() —— run() 会把整个快照换成 {items}，卡片会空掉。
			const [reviewItems, setReviewItems] = react.useState(null);
			const [reviewBusy, setReviewBusy] = react.useState(false);
			// 2026-11-11：老条目补标签。命令行有 retag，界面以前没有入口，
			// 结果一堆知识条目的标签永远是空的（打分里那一档从没生效过）。
			const [tagBusy, setTagBusy] = react.useState(false);
			const [tagNote, setTagNote] = react.useState(null);
			const onRetag = react.useCallback(() => {
				if (tagBusy) return;
				setTagBusy(true);
				setTagNote(null);
				postMutate({ action: "retag" })
					.then((value) => {
						const changed = Number((value && value.changed) || 0);
						setTagNote({
							ok: true,
							text: changed === 0 ? t("knowledgeRetagNone") : t("knowledgeRetagDone").replace("{n}", String(changed)),
						});
						// 补完标签让卡片重拉一次，条数/书目跟着刷新
						if (changed > 0 && typeof props.reload === "function") props.reload();
					})
					.catch((error) => setTagNote({ ok: false, text: (error && error.message) || String(error) }))
					.then(() => setTagBusy(false));
			}, [tagBusy, t, props.reload]);
			const onReview = react.useCallback(() => {
				if (reviewBusy) return;
				setReviewBusy(true);
				postMutate({ action: "reviewKnowledge", limit: 5 })
					.then((value) => {
						setReviewItems(Array.isArray(value && value.items) ? value.items : []);
					})
					.catch((error) => {
						setReviewItems([]);
						setLearnOk(false);
						setLearnNote((error && error.message) || String(error));
					})
					.then(() => setReviewBusy(false));
			}, [reviewBusy]);
			// 2026-11-11：条目作用域。以前只有 /shared-memory scope 命令行能设，
			// 界面上完全没入口 —— 想让某条知识只在当前会话里生效都做不到。
			const [scopeBusy, setScopeBusy] = react.useState("");
			const [scopeNote, setScopeNote] = react.useState(null);
			const onScope = react.useCallback((id, scope) => {
				if (!id || scopeBusy) return;
				setScopeBusy(id + ":" + scope);
				setScopeNote(null);
				postMutate({ action: "setItemScope", module: "knowledge", id, scope })
					.then(() => {
						setScopeNote({ ok: true, text: scope === "session" ? t("knowledgeScopeSessionDone") : t("knowledgeScopeGlobalDone") });
					})
					.catch((error) => {
						setScopeNote({ ok: false, text: (error && error.message) || String(error) });
					})
					.then(() => setScopeBusy(""));
			}, [scopeBusy, t]);
			// 手写一条知识（addKnowledge）：以前只有命令行能加书。
			const [addTitle, setAddTitle] = react.useState("");
			const [addText, setAddText] = react.useState("");
			const [addBusy, setAddBusy] = react.useState(false);
			const [addNote, setAddNote] = react.useState(null);
			const [addOk, setAddOk] = react.useState(false);
			const onAdd = react.useCallback(() => {
				const title = addTitle.trim();
				const text = addText.trim();
				if (addBusy) return;
				if (!title || !text) {
					setAddOk(false);
					setAddNote(t("knowledgeAddEmpty"));
					return;
				}
				setAddBusy(true);
				setAddNote(null);
				postMutate({ action: "addKnowledge", title, text })
					.then((value) => {
						const added = Number((value && value.added) || 0);
						setAddOk(true);
						setAddNote(t("knowledgeAddDone").replace("{n}", String(added)));
						setAddText("");
						if (typeof props.reload === "function") props.reload();
					})
					.catch((error) => {
						setAddOk(false);
						setAddNote((error && error.message) || String(error));
					})
					.then(() => setAddBusy(false));
			}, [addBusy, addTitle, addText, t, props.reload]);
			const onLearn = react.useCallback(() => {
				const url = learnUrl.trim();
				if (!url || learnBusy) return;
				if (!/^https?:\/\//i.test(url)) {
					setLearnOk(false);
					setLearnNote(t("knowledgeLearnBadUrl"));
					return;
				}
				setLearnBusy(true);
				setLearnNote(null);
				postLearn(url)
					.then((body) => {
						// /learn 直接把结果铺在顶层（不像 mutate 包一层 value），别多取一层。
						const added = Number(body.added || 0);
						const extracted = Number(body.extracted || 0);
						setLearnOk(true);
						// 2026-11-11：长文会分块读，读不完要如实说，别让人以为整篇都进去了。
						const covered = body.covered && typeof body.covered === "object" ? body.covered : null;
						const tail = covered && covered.truncated
							? t("knowledgeLearnPartial")
									.replace("{chunks}", String(covered.chunks || 0))
									.replace("{chars}", String(covered.chars || 0))
									.replace("{total}", String(covered.total || 0))
							: "";
						setLearnNote(t("knowledgeLearnDone").replace("{added}", String(added)).replace("{extracted}", String(extracted)) + tail);
						setLearnUrl("");
					})
					.catch((error) => {
						setLearnOk(false);
						setLearnNote((error && error.message) || String(error));
					})
					.then(() => setLearnBusy(false));
			}, [learnUrl, learnBusy, t]);
			// 2026-11-11：贴一段正文也能提炼 —— 服务端 /learn 本来就收 { text, source }，
			// 以前界面只做了 URL 那一半，不联网就没法喂东西给它。
			const onLearnText = react.useCallback(() => {
				const text = learnText.trim();
				if (!text || learnBusy) return;
				if (text.length < 40) {
					setLearnOk(false);
					setLearnNote(t("knowledgeLearnTooShort"));
					return;
				}
				setLearnBusy(true);
				setLearnNote(null);
				postLearn({ text, source: t("knowledgeLearnPastedSource") })
					.then((body) => {
						const added = Number(body.added || 0);
						const extracted = Number(body.extracted || 0);
						setLearnOk(true);
						setLearnNote(t("knowledgeLearnDone").replace("{added}", String(added)).replace("{extracted}", String(extracted)));
						setLearnText("");
					})
					.catch((error) => {
						setLearnOk(false);
						setLearnNote((error && error.message) || String(error));
					})
					.then(() => setLearnBusy(false));
			}, [learnText, learnBusy, t]);
			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsxs("div", { style: styles.cardHead, children: [
					jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("knowledgeTitle") }, "knowledge-heading"),
					jsxRuntime.jsx("span", { style: styles.cardHeadNote, children: (knowledge.libraryCount || knowledge.count || 0) + " 条 · " + (knowledge.bookTotal || 0) + " 本" }, "knowledge-summary"),
				] }, "knowledge-head"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("knowledgeNote") }, "knowledge-note"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: learnUrl,
						placeholder: t("knowledgeLearnPlaceholder"),
						disabled: learnBusy,
						onChange: (event) => setLearnUrl(event && event.target ? event.target.value : ""),
					}, "knowledge-learn-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: learnBusy ? { ...styles.button, opacity: 0.6 } : styles.button,
						disabled: learnBusy,
						onClick: onLearn,
						children: learnBusy ? t("knowledgeLearnBusy") : t("knowledgeLearnButton"),
					}, "knowledge-learn-button"),
				] }, "knowledge-learn-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("textarea", {
						rows: 3,
						style: { ...styles.input, flex: 1, minHeight: 56, resize: "vertical" },
						placeholder: t("knowledgeLearnTextPlaceholder"),
						value: learnText,
						onChange: (event) => setLearnText(event.target.value),
					}, "knowledge-learn-text"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: learnBusy ? { ...styles.button, opacity: 0.6 } : styles.button,
						disabled: learnBusy,
						onClick: onLearnText,
						children: learnBusy ? t("knowledgeLearnBusy") : t("knowledgeLearnTextButton"),
					}, "knowledge-learn-text-button"),
				] }, "knowledge-learn-text-row"),
				learnNote
					? jsxRuntime.jsx("p", { style: learnOk ? styles.hint : { ...styles.hint, color: "#c0392b" }, children: learnNote }, "knowledge-learn-note")
					: null,
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("input", {
						type: "text",
						value: addTitle,
						placeholder: t("knowledgeAddTitlePlaceholder"),
						onChange: (event) => setAddTitle(event.target.value),
						style: styles.input,
					}, "knowledge-add-title"),
				] }, "knowledge-add-title-row"),
				jsxRuntime.jsx("textarea", {
					value: addText,
					placeholder: t("knowledgeAddTextPlaceholder"),
					rows: 2,
					onChange: (event) => setAddText(event.target.value),
					style: styles.textarea,
				}, "knowledge-add-text"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: addBusy ? { ...styles.button, opacity: 0.6 } : styles.button,
						disabled: addBusy,
						onClick: onAdd,
						children: addBusy ? t("knowledgeAddBusy") : t("knowledgeAddButton"),
					}, "knowledge-add-button"),
				] }, "knowledge-add-row"),
				addNote
					? jsxRuntime.jsx("p", { style: addOk ? styles.hint : { ...styles.hint, color: "#c0392b" }, children: addNote }, "knowledge-add-note")
					: null,
				jsxRuntime.jsx("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: reviewBusy ? { ...styles.button, opacity: 0.6 } : styles.button,
						disabled: reviewBusy,
						onClick: onReview,
						children: reviewBusy ? t("knowledgeReviewBusy") : t("knowledgeReviewButton"),
					}, "knowledge-review-button"),
					// 2026-11-11：老条目补标签。命令行早有 retag，界面一直没入口。
					jsxRuntime.jsx("button", {
						type: "button",
						style: tagBusy ? { ...styles.button, opacity: 0.6 } : styles.button,
						disabled: tagBusy,
						onClick: onRetag,
						children: tagBusy ? t("knowledgeRetagBusy") : t("knowledgeRetagButton"),
					}, "knowledge-retag-button"),
				] }, "knowledge-review-row"),
				tagNote
					? jsxRuntime.jsx("p", { style: tagNote.ok ? styles.hint : { ...styles.hint, color: "#c0392b" }, children: tagNote.text }, "knowledge-retag-note")
					: null,
				reviewItems === null
					? null
					: (reviewItems.length === 0
						? jsxRuntime.jsx("p", { style: styles.hint, children: t("knowledgeReviewEmpty") }, "knowledge-review-empty")
						: jsxRuntime.jsx("div", { style: styles.list, children: reviewItems.map((item, index) => jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
							jsxRuntime.jsx("span", { children: String((item && item.text) || "").slice(0, 64) }),
							jsxRuntime.jsxs("span", { style: styles.moduleRow, children: [
								jsxRuntime.jsx("button", {
									type: "button",
									style: styles.button,
									disabled: Boolean(scopeBusy),
									onClick: () => onScope(item && item.id, "session"),
									children: t("knowledgeScopeSession"),
								}, "knowledge-scope-session-" + index),
								jsxRuntime.jsx("button", {
									type: "button",
									style: styles.button,
									disabled: Boolean(scopeBusy),
									onClick: () => onScope(item && item.id, "global"),
									children: t("knowledgeScopeGlobal"),
								}, "knowledge-scope-global-" + index),
							] }, "knowledge-scope-row-" + index),
						] }, "knowledge-review-item-" + index)) }, "knowledge-review-list")),
				scopeNote
					? jsxRuntime.jsx("p", { style: scopeNote.ok ? styles.hint : { ...styles.hint, color: "#c0392b" }, children: scopeNote.text }, "knowledge-scope-note")
					: null,
				books.length === 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: t("knowledgeEmpty") }, "knowledge-empty")
					: jsxRuntime.jsx("div", { style: styles.list, children: books.map((book, index) => jsxRuntime.jsxs("div", { style: styles.row, children: [
						jsxRuntime.jsx("div", { style: styles.moduleName, children: book.name }, "knowledge-book-" + index),
						jsxRuntime.jsx("div", { style: styles.moduleMeta, children: book.count + " 条" }, "knowledge-count-" + index),
					] }, "knowledge-row-" + index)) }, "knowledge-list"),
			] }, "knowledge-card");
		}

		/**
		 * 手动底线卡片：只有钉在这里的条目才会每次强制注入。
		 */
		function ManualBottomlineCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const module = props.module || { items: [] };
			const items = Array.isArray(module.items) ? module.items : [];
			const busy = props.busy === true;
			const draft = typeof props.draft === "string" ? props.draft : "";
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};
			const onAdd = typeof props.onAdd === "function" ? props.onAdd : () => {};
			const onPin = typeof props.onPin === "function" ? props.onPin : () => {};
			const onRemove = typeof props.onRemove === "function" ? props.onRemove : () => {};

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("manualTitle") }, "manual-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("manualNote") }, "manual-note"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: draft,
						placeholder: t("manualPlaceholder"),
						disabled: busy,
						onChange: (event) => onDraft(event && event.target ? event.target.value : ""),
					}, "manual-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.primaryButton,
						disabled: busy || draft.trim().length === 0,
						onClick: onAdd,
						children: t("manualAdd"),
					}, "manual-add"),
				] }, "manual-row"),
				items.length === 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: t("manualEmpty") }, "manual-empty")
					: jsxRuntime.jsxs("ul", { style: styles.list, children: items.map((item) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { style: styles.badge, children: t("manualPinned") }, "manual-badge-" + item.id),
						jsxRuntime.jsx("span", { style: styles.rowText, children: item.text }, "manual-text-" + item.id),
						jsxRuntime.jsx("button", {
							type: "button",
							style: styles.button,
							disabled: busy,
							onClick: () => onPin(item.id, false),
							children: t("manualUnpin"),
						}, "manual-unpin-" + item.id),
						jsxRuntime.jsx("button", {
							type: "button",
							style: styles.dangerButton,
							disabled: busy,
							onClick: () => onRemove(item.id),
							children: t("manualRemove"),
						}, "manual-remove-" + item.id),
					] }, "manual-" + item.id)) }, "manual-list"),
			] }, "manual-card");
		}

		/**
		 * 记忆寿命切换：永久 / 临时。
		 */
		function LifetimeToggle(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const entry = props.entry || {};
			const busy = props.busy === true;
			const onLifetime = typeof props.onLifetime === "function" ? props.onLifetime : () => {};
			const temporary = entry.lifetime === "temporary";
			return jsxRuntime.jsxs("span", { style: styles.moduleRow, children: [
				jsxRuntime.jsx("button", {
					type: "button",
					style: !temporary ? styles.toggleOn : styles.toggle,
					disabled: busy,
					onClick: () => onLifetime("permanent"),
					children: t("lifetimePermanent"),
				}, "lifetime-permanent-" + entry.id),
				jsxRuntime.jsx("button", {
					type: "button",
					style: temporary ? styles.toggleOn : styles.toggle,
					disabled: busy,
					onClick: () => onLifetime("temporary"),
					children: t("lifetimeTemporary"),
				}, "lifetime-temporary-" + entry.id),
			] }, "lifetime-" + (entry.id || "none"));
		}

		/**
		 * 自动互动的生效范围：全部会话 / 指定会话（工作区 → 会话多选）。
		 */
		function AgentiveScopeCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const module = props.module || {};
			const sessions = props.sessions || { workspaces: [], flat: [] };
			const busy = props.busy === true;
			const onScope = typeof props.onScope === "function" ? props.onScope : () => {};
			const onToggleSession = typeof props.onToggleSession === "function" ? props.onToggleSession : () => {};
			const scope = module.scope === "session" ? "session" : "all";
			const selected = Array.isArray(module.sessionIds) ? module.sessionIds : [];
			const manualDraft = props.manualDraft || "";
			const onManualDraft = typeof props.onManualDraft === "function" ? props.onManualDraft : () => {};
			const onManualAdd = typeof props.onManualAdd === "function" ? props.onManualAdd : () => {};
			const onRefresh = typeof props.onRefresh === "function" ? props.onRefresh : () => {};
			const showAll = props.showAll === true;
			const onShowAll = typeof props.onShowAll === "function" ? props.onShowAll : () => {};

			// 默认只列「现在真的开着」的会话：历史快照和别的插件开的子会话先收起来，
			// 免得一个会话的人被十几条历史记录淹没。勾选过的会话始终显示，方便取消。
			const selectedKeys = new Set(selected.map(sessionIdKey));
			const keepSession = (session) => {
				if (showAll || selectedKeys.has(sessionIdKey(session.id))) return true;
				if (session.current === true) return true;
				if (session.live !== true) return false;
				// 子会话（子代理/插件开的）不是用户自己的会话，默认不列出来
				return !session.origin;
			};
			const filterGroup = (workspace) => ({
				...workspace,
				sessions: (Array.isArray(workspace.sessions) ? workspace.sessions : []).filter(keepSession),
			});

			// 兼容两种形状：workspaces（分组）与 flat（扁平清单）
			let groups = Array.isArray(sessions.workspaces) ? sessions.workspaces.map(filterGroup).filter((ws) => ws.sessions.length > 0) : [];
			if (groups.length === 0 && Array.isArray(sessions.flat) && sessions.flat.length > 0) {
				const flatShown = sessions.flat.filter(keepSession);
				if (flatShown.length > 0) groups = [{ id: "__flat__", title: "", path: "", sessions: flatShown }];
			}
			const total = typeof sessions.total === "number" ? sessions.total : groups.reduce((sum, ws) => sum + (ws.sessions || []).length, 0);
			// 活跃数：优先用后端给的总数（不受「只看活跃」过滤影响）
			const liveTotal = typeof sessions.live === "number" ? sessions.live : groups.reduce((sum, ws) => sum + (ws.sessions || []).filter((s) => s.live === true).length, 0);
			const hiddenCount = Math.max(0, total - groups.reduce((sum, ws) => sum + ws.sessions.length, 0));

			function sessionRow(session) {
				const isCurrent = session.current === true || (sessions.current && sessionIdKey(sessions.current) === sessionIdKey(session.id));
				// 2026-11-18 修：勾选结果按「这次渲染时的选中列表」现算，算好直接发给服务端。
				// 以前 onToggleSession 回头去读 modulesRef.current，那个 ref 在请求回来之前是旧的，
				// 连点或者上一次请求还没落地时，算出来的结果会和眼前看到的勾选不一致 —— 表现为「点了没反应」。
				const rowKey = sessionIdKey(session.id);
				const nextIds = selectedKeys.has(rowKey)
					? selected.filter((id) => sessionIdKey(id) !== rowKey)
					: selected.concat([session.id]);
				return jsxRuntime.jsxs("li", { style: styles.row, children: [
					jsxRuntime.jsx("input", {
						type: "checkbox",
						checked: selectedKeys.has(rowKey),
						disabled: busy,
						onChange: () => onToggleSession(session.id, nextIds),
					}, "scope-check-" + session.id),
					jsxRuntime.jsxs("div", { style: styles.rowText, children: [
						jsxRuntime.jsx("div", { style: styles.moduleName, children: session.title || shortSessionId(session.id) }, "scope-session-" + session.id),
						jsxRuntime.jsxs("div", { style: styles.moduleMeta, children: [
							shortSessionId(session.id),
							session.live === true ? " · " + t("scopeLive") : " · " + t("scopeHistory"),
							session.cwd ? " · " + session.cwd : "",
						] }, "scope-meta-" + session.id),
					] }, "scope-text-" + session.id),
					isCurrent ? jsxRuntime.jsx("span", { style: styles.badgeOn, children: t("scopeCurrent") }, "scope-current-" + session.id) : null,
				] }, "scope-session-row-" + session.id);
			}

			// 已经勾选、但当前列表里找不到的会话（比如会话被归档了）也要显示，否则用户没法取消
			const knownKeys = new Set();
			for (const group of groups) for (const session of group.sessions || []) knownKeys.add(sessionIdKey(session.id));
			const orphanIds = selected.filter((id) => !knownKeys.has(sessionIdKey(id)));

			let scopeBody = null;
			if (scope === "session") {
				if (groups.length === 0) {
					scopeBody = jsxRuntime.jsxs("div", { children: [
						jsxRuntime.jsx("p", { style: styles.hint, children: total > 0 && !showAll ? t("scopeNoLive") : t("scopeEmpty") }, "scope-empty"),
						sessions.error ? jsxRuntime.jsx("p", { style: styles.moduleMeta, children: String(sessions.error) }, "scope-error") : null,
					] }, "scope-empty-wrap");
				} else {
					const wsNodes = groups.map((workspace) => jsxRuntime.jsxs("div", { style: styles.card, children: [
						jsxRuntime.jsx("div", { style: styles.moduleName, children: workspace.title || workspace.path || workspace.id }, "scope-ws-" + workspace.id),
						jsxRuntime.jsx("ul", { style: styles.list, children: (workspace.sessions || []).map((session) => sessionRow(session)) }, "scope-sessions-" + workspace.id),
					] }, "scope-ws-card-" + workspace.id));
					scopeBody = jsxRuntime.jsxs("div", { style: styles.list, children: [
						hiddenCount > 0 || !showAll ? jsxRuntime.jsx("p", { style: styles.hint, children: t("scopeHistoryNote") }, "scope-hidden-hint") : null,
						...wsNodes,
						orphanIds.length === 0 ? null : jsxRuntime.jsx("ul", { style: styles.list, children: orphanIds.map((id) => jsxRuntime.jsxs("li", { style: styles.row, children: [
							jsxRuntime.jsx("input", { type: "checkbox", checked: true, disabled: busy, onChange: () => onToggleSession(id) }, "scope-orphan-check-" + id),
							jsxRuntime.jsx("span", { style: styles.rowText, children: shortSessionId(id) + " " + t("scopeUnknown") }, "scope-orphan-" + id),
						] }, "scope-orphan-row-" + id)) }, "scope-orphans"),
						jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
							jsxRuntime.jsx("input", {
								style: styles.input,
								value: manualDraft,
								placeholder: t("scopeManual"),
								disabled: busy,
								onChange: (event) => onManualDraft(event && event.target ? event.target.value : ""),
							}, "scope-manual-input"),
							jsxRuntime.jsx("button", {
								type: "button",
								style: styles.button,
								disabled: busy || !String(manualDraft || "").trim(),
								onClick: onManualAdd,
								children: t("scopeManualAdd"),
							}, "scope-manual-add"),
						] }, "scope-manual-row"),
						jsxRuntime.jsx("p", { style: styles.hint, children: t("scopeManualHint") }, "scope-manual-hint"),
						sessions.error ? jsxRuntime.jsx("p", { style: styles.moduleMeta, children: String(sessions.error) }, "scope-error") : null,
					] }, "scope-workspaces");
				}
			}

			// 时间窗：设了窗口就只在窗口内主动
			const window = module.timeWindow || { enabled: false, start: "09:00", end: "23:00" };
			const onWindow = typeof props.onWindow === "function" ? props.onWindow : () => {};

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("scopeTitle") }, "scope-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("scopeHint") }, "scope-hint"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: scope === "all" ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onScope("all"),
						children: t("scopeAll"),
					}, "scope-all"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: scope === "session" ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onScope("session"),
						children: t("scopeSession"),
					}, "scope-session"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: liveTotal + " " + t("scopeLiveCount") + " / " + total + " " + t("scopeCount") }, "scope-total"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: showAll ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onShowAll(!showAll),
						children: showAll ? t("scopeOnlyLive") : t("scopeShowAll"),
					}, "scope-show-all"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: onRefresh,
						children: t("scopeRefresh"),
					}, "scope-refresh"),
				] }, "scope-row"),
				scope === "session" ? scopeBody : null,
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("timeWindowTitle") }, "window-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: window.enabled ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onWindow({ enabled: !window.enabled }),
						children: window.enabled ? t("windowOn") : t("windowOff"),
					}, "window-toggle"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: window.start,
						// 时间窗关着时也要能改时间：以前这里跟着 window.enabled 一起禁用，
						// 想先填好时间再打开就得点两遍，看着像点不动。
						disabled: busy,
						onChange: (event) => onWindow({ start: event.target.value }),
					}, "window-start"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: window.end,
						disabled: busy,
						onChange: (event) => onWindow({ end: event.target.value }),
					}, "window-end"),
				] }, "window-row"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("timeWindowHint") }, "window-hint"),
			] }, "scope-card");
		}

		/**
		 * 自动互动卡片：定时真的给活跃会话发主动指令。
		 */
		function ProactiveCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const proactive = props.proactive || {};
			const busy = props.busy === true;
			const enabled = proactive.enabled === true;
			const runtime = proactive.runtime || {};
			const intervalMinutes = Math.max(1, Math.round(Number(proactive.intervalMs || 900000) / 60000));
			const intervalValue = props.intervalDraft !== null && props.intervalDraft !== undefined
				? String(props.intervalDraft)
				: String(intervalMinutes);
			// 实际触发间隔是随机的：基准上下浮动 ±50%（jitter 由后端给出，缺省 0.5）
			const jitter = Number(runtime.jitter !== undefined ? runtime.jitter : 0.5);
			const minMinutes = Math.max(1, Math.round(intervalMinutes * (1 - jitter)));
			const maxMinutes = Math.max(minMinutes, Math.round(intervalMinutes * (1 + jitter)));
			const nextIntervalMinutes = Number(runtime.nextIntervalMs || 0) > 0
				? Math.round(Number(runtime.nextIntervalMs) / 60000)
				: 0;
			const nextFireAt = Number(runtime.nextFireAt || 0);
			const onToggle = typeof props.onToggle === "function" ? props.onToggle : () => {};
			const onInterval = typeof props.onInterval === "function" ? props.onInterval : () => {};
			const onIntervalDraft = typeof props.onIntervalDraft === "function" ? props.onIntervalDraft : () => {};
			const onNow = typeof props.onNow === "function" ? props.onNow : () => {};

			// 心情驱动（2026-11-02 新增）：自动互动说话前先看心情
			const moodDrive = proactive.mood || {};
			const moodDriveOn = moodDrive.enabled !== false;
			const onMoodDrive = typeof props.onMoodDrive === "function" ? props.onMoodDrive : () => {};
			const moodDriveDraft = props.moodDriveDraft || {};
			const onMoodDriveDraft = typeof props.onMoodDriveDraft === "function" ? props.onMoodDriveDraft : () => {};
			const driveLow = moodDriveDraft.lowMood !== undefined ? String(moodDriveDraft.lowMood) : String(moodDrive.lowMood !== undefined ? moodDrive.lowMood : 45);
			const driveHigh = moodDriveDraft.highMood !== undefined ? String(moodDriveDraft.highMood) : String(moodDrive.highMood !== undefined ? moodDrive.highMood : 78);
			const driveMax = moodDriveDraft.maxPerDay !== undefined ? String(moodDriveDraft.maxPerDay) : String(moodDrive.maxPerDay !== undefined ? moodDrive.maxPerDay : 3);
			const driveQuiet = moodDriveDraft.quietMinutes !== undefined ? String(moodDriveDraft.quietMinutes) : String(Math.round(Number(moodDrive.quietPeriodMs || 1800000) / 60000));
			const onDriveSave = () => {
				onMoodDrive({
					lowMood: Number(driveLow),
					highMood: Number(driveHigh),
					maxPerDay: Number(driveMax),
					quietPeriodMs: Number(driveQuiet) * 60000,
				});
			};

			const lastFiredAt = Number(runtime.lastFiredAt || 0);
			const statusBits = [
				runtime.running ? t("proactiveRunning") : t("proactiveStopped"),
				t("proactiveFired") + " " + Number(runtime.fired || 0),
				t("proactiveSkipped") + " " + Number(runtime.skipped || 0),
				t("proactiveTracking") + " " + Number(runtime.trackedAgents || 0) + " " + t("scopeCount"),
				t("proactiveLastFired") + "：" + (lastFiredAt ? new Date(lastFiredAt).toLocaleString("zh-CN") : t("proactiveNever")),
			];
			if (runtime.running) {
				statusBits.push(t("proactiveNextFire") + "：" + (
					nextFireAt
						? new Date(nextFireAt).toLocaleString("zh-CN")
						+ (nextIntervalMinutes > 0 ? `（约 ${nextIntervalMinutes} 分钟后）` : "")
						: t("proactiveNever")
				));
			}

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("proactiveTitle") }, "proactive-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("proactiveNote") }, "proactive-note"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("proactiveInterval") }, "proactive-interval-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: intervalValue,
						disabled: busy,
						onChange: (event) => onIntervalDraft(event && event.target ? event.target.value : ""),
					}, "proactive-interval-input"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: t("proactiveIntervalUnit") }, "proactive-interval-unit"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => onInterval(intervalValue),
						children: t("proactiveIntervalApply"),
					}, "proactive-interval-save"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: onNow,
						children: t("proactiveNow"),
					}, "proactive-now"),
				] }, "proactive-interval-row"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("proactiveIntervalHint").replace("{min}", String(minMinutes)).replace("{max}", String(maxMinutes)) }, "proactive-interval-hint"),
				jsxRuntime.jsx("p", { style: styles.hint, children: statusBits.join(" · ") }, "proactive-status"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("proactiveStatusHint") }, "proactive-status-hint"),
				// ── 心情驱动 ──────────────────────────────────────
				jsxRuntime.jsx("h4", { style: styles.moduleName, children: t("moodDriveTitle") }, "mood-drive-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("moodDriveNote") }, "mood-drive-note"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: moodDriveOn ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onMoodDrive({ enabled: !moodDriveOn }),
						children: moodDriveOn ? t("moodDriveEnabled") : t("moodDriveDisabled"),
					}, "mood-drive-toggle"),
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodDriveLow") }, "mood-drive-low-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: driveLow,
						disabled: busy || !moodDriveOn,
						onChange: (event) => onMoodDriveDraft({ lowMood: event && event.target ? event.target.value : "" }),
					}, "mood-drive-low"),
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodDriveHigh") }, "mood-drive-high-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: driveHigh,
						disabled: busy || !moodDriveOn,
						onChange: (event) => onMoodDriveDraft({ highMood: event && event.target ? event.target.value : "" }),
					}, "mood-drive-high"),
				] }, "mood-drive-row-1"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodDriveMaxPerDay") }, "mood-drive-max-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: driveMax,
						disabled: busy || !moodDriveOn,
						onChange: (event) => onMoodDriveDraft({ maxPerDay: event && event.target ? event.target.value : "" }),
					}, "mood-drive-max"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: t("moodDriveMaxPerDayUnit") }, "mood-drive-max-unit"),
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodDriveQuiet") }, "mood-drive-quiet-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: driveQuiet,
						disabled: busy || !moodDriveOn,
						onChange: (event) => onMoodDriveDraft({ quietMinutes: event && event.target ? event.target.value : "" }),
					}, "mood-drive-quiet"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: t("moodDriveQuietUnit") }, "mood-drive-quiet-unit"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy || !moodDriveOn,
						onClick: onDriveSave,
						children: t("moodDriveApply"),
					}, "mood-drive-save"),
				] }, "mood-drive-row-2"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: moodDrive.allowConcern === false ? styles.toggle : styles.toggleOn,
						disabled: busy || !moodDriveOn,
						onClick: () => onMoodDrive({ allowConcern: moodDrive.allowConcern === false }),
						children: t("moodDriveConcern"),
					}, "mood-drive-concern"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: moodDrive.allowShare === false ? styles.toggle : styles.toggleOn,
						disabled: busy || !moodDriveOn,
						onClick: () => onMoodDrive({ allowShare: moodDrive.allowShare === false }),
						children: t("moodDriveShare"),
					}, "mood-drive-share"),
				] }, "mood-drive-row-3"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("moodDriveHint").replace("{low}", driveLow).replace("{high}", driveHigh).replace("{quiet}", driveQuiet) }, "mood-drive-hint"),
			] }, "proactive-card");
		}

		/**
		 * 心情维度 → 一行短描述。2026-11-03（P1-12）。
		 * 2026-11-12：原来写死 `>= 20`（按 0~100 名义量程拍的门槛），
		 * 真值常年 0~5 → 这一行常年空白。改成相对量纲：跟最高那维比。
		 */
		function moodDimsText(dims, t) {
			const tr = typeof t === "function" ? t : (key) => key;
			if (!dims || typeof dims !== "object") return "";
			const labels = {
				happy: "开心", calm: "踏实", sweet: "甜蜜",
				heartache: "心疼", worry: "担心", sad: "难过",
				jealous: "吃醋",
			};
			const rows = Object.keys(dims)
				.map((key) => ({ key, value: Number(dims[key] || 0) }))
				.filter((item) => item.value > 0)
				.sort((a, b) => b.value - a.value);
			if (!rows.length) return "";
			const top = rows[0].value;
			if (top < 2) return "";
			const cut = Math.max(2, Math.ceil(top * 0.6));
			const parts = rows
				.filter((item) => item.value >= cut)
				.slice(0, 3)
				.map((item) => `${labels[item.key] || item.key} ${item.value}`);
			return parts.length ? `${tr("moodDims")}: ${parts.join("、")}` : "";
		}

		/**
		 * 最近一次判定理由 + 可信度。2026-11-03（P1-12）。
		 */
		function moodReasonText(reason, confidence, t) {
			const tr = typeof t === "function" ? t : (key) => key;
			const text = String(reason || "").trim();
			if (!text) return "";
			const pct = Number(confidence || 0);
			return `${tr("moodReason")}: ${text.slice(0, 80)}${pct ? ` (${pct}%)` : ""}`;
		}

		/**
		 * 最近心情轨迹（最多 3 条，压成一行）。2026-11-03（P1-12）。
		 */
		function moodTimelineText(timeline, t) {
			const tr = typeof t === "function" ? t : (key) => key;
			const list = Array.isArray(timeline) ? timeline : [];
			if (!list.length) return "";
			const parts = list.slice(-3).map((entry) => {
				const at = Number(entry?.at || 0);
				const delta = Number(entry?.delta || 0);
				const sign = delta > 0 ? "+" : "";
				const when = at ? new Date(at).toLocaleTimeString() : "";
				return `${when} ${Number(entry?.mood || 0)}(${sign}${delta})`;
			});
			return `${tr("moodTimeline")}: ${parts.join(" · ")}`;
		}

		/**
		 * 心情卡片：开关、说法方式、基线、半衰期、可信度门槛、每天上限，
		 * 以及各个会话当前的心情。
		 */
		function MoodCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const emotion = props.emotion || {};
			const config = emotion.config || {};
			const busy = props.busy === true;
			const sessions = Array.isArray(emotion.sessions) ? emotion.sessions : [];
			const draft = props.draft || {};
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};
			const onToggle = typeof props.onToggle === "function" ? props.onToggle : () => {};
			const onSave = typeof props.onSave === "function" ? props.onSave : () => {};
			const onReset = typeof props.onReset === "function" ? props.onReset : () => {};

			const enabled = config.enabled === true;
			const mode = String(config.injectMode || "event");
			const modeText = { off: t("moodModeOff"), label: t("moodModeLabel"), event: t("moodModeEvent") };

			const numField = (key, label, hint, unit) => jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
				jsxRuntime.jsx("span", { style: styles.fieldLabel, children: label }, "mood-field-" + key),
				jsxRuntime.jsx("input", {
					type: "number",
					style: styles.input,
					value: draft[key] !== undefined && draft[key] !== null ? String(draft[key]) : String(config[key] ?? 0),
					disabled: busy,
					onChange: (event) => onDraft(key, event && event.target ? event.target.value : ""),
				}, "mood-input-" + key),
				unit ? jsxRuntime.jsx("span", { style: styles.moduleMeta, children: unit }, "mood-unit-" + key) : null,
			] }, "mood-field-wrap-" + key);

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("moodTitle") }, "mood-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("moodNote") }, "mood-note"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodEnabled") }, "mood-enabled-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: enabled ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onToggle(!enabled),
						title: enabled ? t("enabledLabel") : t("disabledLabel"),
						"aria-pressed": enabled ? "true" : "false",
						children: (enabled ? "● " : "○ ") + (enabled ? t("enabled") : t("disabled")),
					}, "mood-toggle"),
				] }, "mood-enabled-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("moodMode") }, "mood-mode-label"),
					jsxRuntime.jsx("select", {
						style: styles.select,
						value: mode,
						disabled: busy,
						onChange: (event) => onSave({ injectMode: event && event.target ? event.target.value : "event" }),
						children: [
							jsxRuntime.jsx("option", { value: "off", children: t("moodModeOff") }, "mood-mode-off"),
							jsxRuntime.jsx("option", { value: "label", children: t("moodModeLabel") }, "mood-mode-label"),
							jsxRuntime.jsx("option", { value: "event", children: t("moodModeEvent") }, "mood-mode-event"),
						],
					}, "mood-mode-select"),
				] }, "mood-mode-row"),
				numField("moodBase", t("moodBase"), t("moodBaseHint"), ""),
				numField("decayHalfHours", t("moodDecay"), t("moodDecayHint"), t("moodDecayUnit")),
				numField("injectConfidence", t("moodConfidence"), t("moodConfidenceHint"), ""),
				numField("injectPerDay", t("moodPerDay"), t("moodPerDayHint"), t("moodPerDayUnit")),
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.button,
					disabled: busy,
					onClick: () => onSave({
						moodBase: Number(draft.moodBase !== undefined ? draft.moodBase : config.moodBase),
						decayHalfHours: Number(draft.decayHalfHours !== undefined ? draft.decayHalfHours : config.decayHalfHours),
						injectConfidence: Number(draft.injectConfidence !== undefined ? draft.injectConfidence : config.injectConfidence),
						injectPerDay: Number(draft.injectPerDay !== undefined ? draft.injectPerDay : config.injectPerDay),
					}),
					children: t("moodSave"),
				}, "mood-save"),
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("moodSessions") }, "mood-sessions-heading"),
				sessions.length === 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: t("moodEmpty") }, "mood-empty")
					: jsxRuntime.jsxs("ul", { style: styles.list, children: sessions.map((s) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { style: styles.badge, children: String(s.sessionId || "").slice(0, 8) }, "mood-session-" + s.sessionId),
						jsxRuntime.jsx("span", { style: styles.rowText, children: `${s.band} · ${Number(s.mood ?? 0)}` }, "mood-band-" + s.sessionId),
						jsxRuntime.jsx("span", { style: styles.moduleMeta, children: `${t("moodJudgements")} ${Number(s.judgements || 0)}` }, "mood-judge-" + s.sessionId),
						// 2026-11-03（P1-12）：把「为什么是这个心情」摆出来。
						// 以前只显示「开心 · 70」，看不到判定理由和情绪维度，
						// 老大只能猜；现在直接列出主要维度 + 最近理由 + 轨迹。
						jsxRuntime.jsx("span", { style: styles.moduleMeta, children: moodDimsText(s.dims, t) }, "mood-dims-" + s.sessionId),
						jsxRuntime.jsx("span", { style: styles.moduleMeta, children: moodReasonText(s.reason, s.confidence, t) }, "mood-reason-" + s.sessionId),
						jsxRuntime.jsx("span", { style: styles.moduleMeta, children: moodTimelineText(s.timeline, t) }, "mood-timeline-" + s.sessionId),
						jsxRuntime.jsx("button", {
							type: "button",
							style: styles.dangerButton,
							disabled: busy,
							onClick: () => onReset(s.sessionId),
							children: t("moodReset"),
						}, "mood-reset-" + s.sessionId),
					] }, "mood-row-" + s.sessionId)) }, "mood-session-list"),
				sessions.length > 0
					? jsxRuntime.jsx("button", {
						type: "button",
						style: styles.dangerButton,
						disabled: busy,
						onClick: () => onReset(""),
						children: t("moodResetAll"),
					}, "mood-reset-all")
					: null,
			] }, "mood-card");
		}

		/**
		 * 表情包卡片：设置目录、看目录里有什么、往目录里加一个。
		 */
		function EmojiCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const emoji = props.emoji || { dir: "", exists: false, items: [], count: 0 };
			const busy = props.busy === true;
			const draft = props.draft || { dir: "", name: "", value: "" };
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};
			const onSaveDir = typeof props.onSaveDir === "function" ? props.onSaveDir : () => {};
			const onAdd = typeof props.onAdd === "function" ? props.onAdd : () => {};
			const items = Array.isArray(emoji.items) ? emoji.items : [];
			const emojiDirText = String(emoji.dir ?? "");
			const auto = emoji.auto || {};
			const autoEnabled = auto.enabled !== false;
			const autoMinutes = Math.max(1, Math.round(Number(auto.intervalMs || 300000) / 60000));
			const scannedAt = Number(auto.scannedAt || 0);
			const changes = Array.isArray(auto.changes) ? auto.changes : [];
			const lastChange = changes.length ? changes[0] : null;
			const intervalValue = props.intervalDraft !== null && props.intervalDraft !== undefined
				? String(props.intervalDraft)
				: String(autoMinutes);
			const onToggleAuto = typeof props.onToggleAuto === "function" ? props.onToggleAuto : () => {};
			const onRescan = typeof props.onRescan === "function" ? props.onRescan : () => {};
			const onInterval = typeof props.onInterval === "function" ? props.onInterval : () => {};
			const onIntervalDraft = typeof props.onIntervalDraft === "function" ? props.onIntervalDraft : () => {};
			// 阶段 B：语义表情（按心情挑 key）+ dsh-emoji 表情包（只读展示）
			const semantic = props.semantic || { enabled: true, mode: "auto" };
			const semanticOn = semantic.enabled !== false;
			const semanticMode = String(semantic.mode || "auto");
			const onSemantic = typeof props.onSemantic === "function" ? props.onSemantic : () => {};
			const packs = Array.isArray(emoji.packs) ? emoji.packs : [];
			const rejectedPacks = Array.isArray(emoji.packsRejected) ? emoji.packsRejected : [];
			const builtin = emoji.builtin || null;
			const builtinMeta = builtin && builtin.exists
				? String(builtin.pack && builtin.pack.name ? builtin.pack.name : "builtin") + " " + String(builtin.count) + " 张 · " + String(builtin.mappedTotal || builtin.mapped) + " 个语义 key 已就绪" + (builtin.extraMapped > 0 ? "（含 " + String(builtin.extraMapped) + " 张日常）" : "") + (builtin.pack && builtin.pack.license ? "（素材 " + String(builtin.pack.license) + "）" : "")
				: t("emojiBuiltinNone");
			const packsMeta = packs.length
				? packs.map((pack) => pack.name + (pack.version ? " " + pack.version : "") + "（" + (Array.isArray(pack.keys) ? pack.keys.length : 0) + "）").join("、")
				: t("emojiPacksNone");

			const changeText = lastChange
				? [
					(lastChange.added || []).length ? "+" + (lastChange.added || []).join("、") : "",
					(lastChange.removed || []).length ? "-" + (lastChange.removed || []).join("、") : "",
				].filter((part) => part.length > 0).join(" ")
				: "";
			const statusBits = [
				t("emojiScanned") + "：" + (scannedAt ? new Date(scannedAt).toLocaleString("zh-CN") : t("emojiNever")),
				emoji.exists ? t("emojiTextCount") + " " + Number(emoji.textCount || 0) + " / " + t("emojiImageCount") + " " + Number(emoji.imageCount || 0) : "",
				changeText ? t("emojiChangeTitle") + "：" + changeText : "",
			].filter((part) => String(part || "").length > 0);

			const rows = items.length
				? items.map((item) => jsxRuntime.jsxs("li", { style: styles.row, children: [
					jsxRuntime.jsx("span", { style: styles.rowText, children: item.name }, "emoji-name-" + item.name),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: item.kind === "image" ? "[" + t("emojiImageTag") + "]" + (item.size ? " " + Math.round(item.size / 1024) + "KB" : "") : item.value }, "emoji-value-" + item.name),
				] }, "emoji-row-" + item.name))
				: [jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiEmpty") }, "emoji-empty")];

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("emojiTitle") }, "emoji-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiNote") }, "emoji-note"),
				jsxRuntime.jsx("p", { style: styles.hint, children: [emoji.exists ? String(emoji.count || 0) + " " + t("emojiCount") : (emoji.error || ""), emojiDirText].filter((part) => String(part || "").length > 0).join(" · ") }, "emoji-path"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("emojiAuto") }, "emoji-auto-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => onToggleAuto(!autoEnabled),
						children: autoEnabled ? t("emojiAutoToggleOn") : t("emojiAutoToggleOff"),
					}, "emoji-auto-toggle"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: autoEnabled ? t("emojiAutoOn") : t("emojiAutoOff") }, "emoji-auto-state"),
				] }, "emoji-auto-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("emojiInterval") }, "emoji-interval-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: intervalValue,
						disabled: busy,
						onChange: (event) => onIntervalDraft(event && event.target ? event.target.value : ""),
					}, "emoji-interval-input"),
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: t("emojiIntervalUnit") }, "emoji-interval-unit"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => onInterval(intervalValue),
						children: t("emojiIntervalApply"),
					}, "emoji-interval-save"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: onRescan,
						children: t("emojiRescan"),
					}, "emoji-rescan"),
				] }, "emoji-interval-row"),
				jsxRuntime.jsx("p", { style: styles.hint, children: statusBits.join(" · ") }, "emoji-auto-status"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiAutoHint") }, "emoji-auto-hint"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("emojiDefault") }, "emoji-default-label"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: String(props.defaultEmoji || ""),
						placeholder: t("emojiDefaultPlaceholder"),
						disabled: busy,
						onChange: (event) => {
							const onDefaultEmoji = typeof props.onDefaultEmoji === "function" ? props.onDefaultEmoji : () => {};
							onDefaultEmoji(event && event.target ? event.target.value : "");
						},
					}, "emoji-default-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => {
							const commit = typeof props.onDefaultEmojiCommit === "function" ? props.onDefaultEmojiCommit : () => {};
							commit();
						},
						children: t("emojiSave"),
					}, "emoji-default-save"),
				] }, "emoji-default-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: draft.dir || "",
						placeholder: t("emojiDirPlaceholder"),
						disabled: busy,
						onChange: (event) => onDraft({ dir: event && event.target ? event.target.value : "" }),
					}, "emoji-dir-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: onSaveDir,
						children: t("emojiSave"),
					}, "emoji-dir-save"),
				] }, "emoji-dir-row"),
				jsxRuntime.jsxs("ul", { style: styles.list, children: rows }, "emoji-list"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: draft.name || "",
						placeholder: t("emojiName"),
						disabled: busy,
						onChange: (event) => onDraft({ name: event && event.target ? event.target.value : "" }),
					}, "emoji-name-input"),
					jsxRuntime.jsx("input", {
						style: styles.input,
						value: draft.value || "",
						placeholder: t("emojiValue"),
						disabled: busy,
						onChange: (event) => onDraft({ value: event && event.target ? event.target.value : "" }),
					}, "emoji-value-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.primaryButton,
						disabled: busy,
						onClick: onAdd,
						children: t("emojiAdd"),
					}, "emoji-add"),
				] }, "emoji-add-row"),
				// ── 阶段 B：按心情挑表情 + dsh-emoji 表情包 ──
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("emojiSemantic") }, "emoji-semantic-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: semanticOn ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onSemantic({ enabled: !semanticOn }),
						title: semanticOn ? t("enabledLabel") : t("disabledLabel"),
						"aria-pressed": semanticOn ? "true" : "false",
						children: (semanticOn ? "● " : "○ ") + (semanticOn ? t("enabled") : t("disabled")),
					}, "emoji-semantic-toggle"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: !semanticOn || semanticMode === "off" ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onSemantic({ enabled: true, mode: "off" }),
						children: t("emojiSemanticOff"),
					}, "emoji-semantic-off"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: semanticMode === "auto" ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onSemantic({ enabled: true, mode: "auto" }),
						children: t("emojiSemanticAuto"),
					}, "emoji-semantic-auto"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: semanticMode === "frequent" ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onSemantic({ enabled: true, mode: "frequent" }),
						children: t("emojiSemanticFrequent"),
					}, "emoji-semantic-frequent"),
				] }, "emoji-semantic-row"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiSemanticHint") }, "emoji-semantic-hint"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiBuiltin") + "：" + builtinMeta + (builtin && builtin.exists && builtin.pack && builtin.pack.source ? "，来源见 assets/emoji/NOTICE.txt" : "") }, "emoji-builtin"),
								jsxRuntime.jsx("p", { style: styles.hint, children: t("emojiPacksTitle") + "：" + packsMeta + (packs.length && emoji.packsDir ? "（" + t("emojiPacksDir") + "：" + String(emoji.packsDir) + "）" : "") }, "emoji-packs"),
								rejectedPacks.length > 0
									? jsxRuntime.jsxs("div", { style: styles.boundaryBox, children: [
										jsxRuntime.jsx("p", { style: styles.boundaryHead, children: t("emojiPacksRejected") }, "emoji-rejected-head"),
										jsxRuntime.jsxs("ul", { style: styles.boundaryList, children: rejectedPacks.map((pack) => jsxRuntime.jsxs("li", {
											style: styles.boundaryItem,
											children: [
												jsxRuntime.jsx("span", { style: styles.boundaryLabel, children: pack.name || pack.id }, "emoji-rejected-label"),
												jsxRuntime.jsx("span", { style: styles.hint, children: (Array.isArray(pack.problems) ? pack.problems : []).join("；") }, "emoji-rejected-problems"),
											],
										}, "emoji-rejected-item")) }, "emoji-rejected-list"),
									] }, "emoji-rejected-box")
									: null,
			] }, "emoji-card");
		}

		/**
		 * 人设卡片：列出全部人设、切换、编辑/新建、删除。
		 */
		// 跨机同步卡片：一个私有仓库当「共用大脑」，多台设备 pull-merge-push。
		function RemoteSyncCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const sync = props.remoteSync || {};
			const runtime = sync.runtime || {};
			const busy = props.busy === true || runtime.busy === true;
			const draft = props.draft || {};
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};
			const onSave = typeof props.onSave === "function" ? props.onSave : () => {};
			const onToggle = typeof props.onToggle === "function" ? props.onToggle : () => {};
			const onNow = typeof props.onNow === "function" ? props.onNow : () => {};
			const [boundaryOpen, setBoundaryOpen] = react.useState(false);
			const boundary = sync.boundary || null;

			const enabled = sync.enabled === true;
			const repo = draft.repo !== undefined ? draft.repo : String(sync.repo || "");
			const branch = draft.branch !== undefined ? draft.branch : String(sync.branch || "main");
			const minutes = draft.minutes !== undefined
				? draft.minutes
				: String(Math.max(1, Math.round(Number(sync.intervalMs || 600000) / 60000)));
			const token = draft.token !== undefined ? draft.token : "";
			const tokenState = sync.hasToken ? t("remoteSyncTokenSaved") : (sync.tokenFromEnv ? t("remoteSyncTokenEnv") : "");
			const lastSync = Number(sync.lastSyncAt || 0) > 0
				? new Date(Number(sync.lastSyncAt)).toLocaleString()
				: t("remoteSyncNever");
			const statusLine = t("remoteSyncStatus") + "：" + lastSync
				+ " · " + String(sync.trackedEntries || 0) + " " + t("remoteSyncEntries")
				+ (Number(sync.tombstones || 0) > 0 ? " · " + String(sync.tombstones) + " " + t("remoteSyncDeleted") : "");
			const errorLine = sync.lastError || runtime.lastError;

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("remoteSyncTitle") }, "remote-sync-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("remoteSyncNote") }, "remote-sync-note"),
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.button,
					children: t("remoteSyncBoundaryToggle"),
					onClick: () => setBoundaryOpen((prev) => !prev),
				}, "remote-sync-boundary-toggle"),
				boundaryOpen && boundary
					? jsxRuntime.jsxs("div", { style: styles.boundaryBox, children: [
						jsxRuntime.jsx("p", { style: styles.boundaryHead, children: t("remoteSyncShared") }, "remote-sync-boundary-shared-head"),
						jsxRuntime.jsxs("ul", { style: styles.boundaryList, children: boundary.shared.map((row) => jsxRuntime.jsxs("li", {
							style: styles.boundaryItem,
							children: [
								jsxRuntime.jsx("span", { style: styles.boundaryLabel, children: row.label }, "remote-sync-boundary-label"),
								jsxRuntime.jsx("span", { style: styles.hint, children: row.detail }, "remote-sync-boundary-detail"),
							],
						}, "remote-sync-boundary-item")) }, "remote-sync-boundary-shared-list"),
						jsxRuntime.jsx("p", { style: styles.boundaryHead, children: t("remoteSyncLocal") }, "remote-sync-boundary-local-head"),
						jsxRuntime.jsxs("ul", { style: styles.boundaryList, children: boundary.localOnly.map((row) => jsxRuntime.jsxs("li", {
							style: styles.boundaryItem,
							children: [
								jsxRuntime.jsx("span", { style: styles.boundaryLabel, children: row.label }, "remote-sync-boundary-label"),
								jsxRuntime.jsx("span", { style: styles.hint, children: row.detail }, "remote-sync-boundary-detail"),
							],
						}, "remote-sync-boundary-item")) }, "remote-sync-boundary-local-list"),
						jsxRuntime.jsx("p", { style: styles.hint, children: t("remoteSyncBoundaryNote") }, "remote-sync-boundary-note"),
					] }, "remote-sync-boundary-box")
					: null,
				jsxRuntime.jsxs("div", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("remoteSyncRepo") }, "remote-sync-repo-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: repo,
						placeholder: t("remoteSyncRepoPlaceholder"),
						disabled: busy,
						onChange: (event) => onDraft({ repo: event && event.target ? event.target.value : "" }),
					}, "remote-sync-repo-input"),
				] }, "remote-sync-repo-field"),
				jsxRuntime.jsxs("div", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("remoteSyncToken") + tokenState }, "remote-sync-token-label"),
					jsxRuntime.jsx("input", {
						type: "password",
						style: styles.input,
						value: token,
						placeholder: t("remoteSyncTokenHint"),
						disabled: busy,
						onChange: (event) => onDraft({ token: event && event.target ? event.target.value : "" }),
					}, "remote-sync-token-input"),
				] }, "remote-sync-token-field"),
				jsxRuntime.jsxs("div", { style: styles.syncFieldRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("remoteSyncBranch") }, "remote-sync-branch-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: branch,
						disabled: busy,
						onChange: (event) => onDraft({ branch: event && event.target ? event.target.value : "" }),
					}, "remote-sync-branch-input"),
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("remoteSyncInterval") }, "remote-sync-interval-label"),
					jsxRuntime.jsx("input", {
						type: "number",
						min: 1,
						style: styles.input,
						value: minutes,
						disabled: busy,
						onChange: (event) => onDraft({ minutes: event && event.target ? event.target.value : "" }),
					}, "remote-sync-interval-input"),
					jsxRuntime.jsx("span", { style: styles.weightValue, children: t("remoteSyncIntervalUnit") }, "remote-sync-interval-unit"),
				] }, "remote-sync-branch-row"),
				jsxRuntime.jsxs("div", { style: styles.actionRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: enabled ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onToggle({ enabled: !enabled }),
						children: enabled ? t("remoteSyncOn") : t("remoteSyncOff"),
					}, "remote-sync-toggle"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.buttonPrimary,
						disabled: busy,
						children: t("remoteSyncSave"),
						onClick: () => onSave({ repo, branch, minutes, token }),
					}, "remote-sync-save"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						children: t("remoteSyncNow"),
						onClick: onNow,
					}, "remote-sync-now"),
					busy
						? jsxRuntime.jsx("span", { style: styles.hint, children: t("remoteSyncBusy") }, "remote-sync-busy")
						: null,
				] }, "remote-sync-actions"),
				jsxRuntime.jsx("p", { style: styles.hint, children: statusLine }, "remote-sync-status"),
				jsxRuntime.jsx("p", { style: styles.hint, children: (t("remoteSyncDevice") + "：" + String(sync.deviceId || "—")) }, "remote-sync-device"),
				errorLine ? jsxRuntime.jsx("p", { style: styles.hint, children: String(errorLine) }, "remote-sync-error") : null,
				Array.isArray(runtime.lastSummary) && runtime.lastSummary.length > 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: runtime.lastSummary.join(" · ") }, "remote-sync-summary")
					: null,
			] });
		}

		function PersonaCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const persona = props.persona || {};
			const list = Array.isArray(persona.list) ? persona.list : (Array.isArray(persona.list && persona.list.list) ? persona.list.list : []);
			const busy = props.busy === true;
			const onUse = typeof props.onUse === "function" ? props.onUse : () => {};
			const onSave = typeof props.onSave === "function" ? props.onSave : () => {};
			const onDelete = typeof props.onDelete === "function" ? props.onDelete : () => {};
			const editing = props.editing === true;
			const draftName = typeof props.draftName === "string" ? props.draftName : "";
			const draftText = typeof props.draftText === "string" ? props.draftText : "";
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};
			const onEdit = typeof props.onEdit === "function" ? props.onEdit : () => {};
			// 养鱼插件同步（0.9.11）：把共享大脑的人设镜像进 dsh-persona-dafeiyu
			const personaSync = props.personaSync || {};
			const personaSyncOn = personaSync.enabled !== false;
			const onPersonaSync = typeof props.onPersonaSync === "function" ? props.onPersonaSync : () => {};
			const onPersonaSyncNow = typeof props.onPersonaSyncNow === "function" ? props.onPersonaSyncNow : () => {};
			const whaleSync = personaSync.whale || {};
			const [ownerDraft, setOwnerDraft] = react.useState(null);
			const ownerValue = ownerDraft == null ? (whaleSync.ownerTitle ? String(whaleSync.ownerTitle) : "") : ownerDraft;
			const whaleProblemKey = whaleSync.problem === "not-json" ? "personaWhaleConfigNotJson"
				: whaleSync.problem === "not-object" ? "personaWhaleConfigNotObject"
				: whaleSync.problem === "persona-not-object" ? "personaWhaleConfigPersonaShape"
				: "personaWhaleConfigUnreadable";
			const whaleProblemText = t("personaWhaleConfigBroken")
				.split("{reason}").join(t(whaleProblemKey))
				.split("{file}").join(whaleSync.configFile ? String(whaleSync.configFile) : "—");
			const personaSyncText = t("personaSyncHint")
				.split("{n}").join(String(personaSync.mirrored == null ? 0 : personaSync.mirrored))
				.split("{current}").join(personaSync.pluginCurrent ? String(personaSync.pluginCurrent) : "—")
				.split("{name}").join(whaleSync.name ? String(whaleSync.name) : "—")
				.split("{self}").join(whaleSync.selfClaim ? String(whaleSync.selfClaim) : "—")
				.split("{bytes}").join(String(whaleSync.personaBytes == null ? 0 : whaleSync.personaBytes));

			// 「按会话指定」：把工作区里的会话摊平成一个下拉列表
			const sessionDraft = props.sessionDraft || { sessionId: "", personaId: "" };
			const onSessionDraft = typeof props.onSessionDraft === "function" ? props.onSessionDraft : () => {};
			const onSessionPersona = typeof props.onSessionPersona === "function" ? props.onSessionPersona : () => {};
			const onClearSessionPersona = typeof props.onClearSessionPersona === "function" ? props.onClearSessionPersona : () => {};
			// 人设的会话选择默认只看现在开着的会话，历史会话要手动展开
			const [sessionShowAll, setSessionShowAll] = react.useState(false);
			const sessionSource = props.sessions || {};
			const sessionOptions = [];
			const seenSessions = new Set();
			// 已经单独指定过人设的会话：即使现在不在线也要留在列表里（能改、能取消）
			const assignedSessionKeys = new Set(Object.keys(persona.bySession && typeof persona.bySession === "object" ? persona.bySession : {}).map(sessionIdKey));
			const pushSession = (session, workspaceTitle) => {
				if (!session || typeof session.id !== "string" || seenSessions.has(session.id)) return;
				seenSessions.add(session.id);
				const suffix = [];
				if (workspaceTitle) suffix.push(workspaceTitle);
				if (session.current === true || sessionSource.current === session.id) suffix.push(t("scopeCurrent"));
				// 历史会话标一下，免得下拉框里一长串分不清哪些是现在开着的
				if (session.live !== true && session.current !== true && sessionSource.current !== session.id) suffix.push(t("scopeHistory"));
				sessionOptions.push({ id: session.id, title: (session.title || shortSessionId(session.id)) + (suffix.length ? " · " + suffix.join(" · ") : ""), live: session.live === true });
			};
			for (const workspace of Array.isArray(sessionSource.workspaces) ? sessionSource.workspaces : []) {
				for (const session of workspace.sessions || []) pushSession(session, workspace.title || workspace.path || "");
			}
			for (const session of Array.isArray(sessionSource.flat) ? sessionSource.flat : []) pushSession(session, "");
			// 默认只列「现在真的开着」的会话：以前把整份历史会话全铺出来，
			// 用户明明只开着一个会话，却看到二十多条可以选的条目。
			// 与自动互动的作用域列表同一套口径（当前会话 + 活跃会话，排除子代理）。
			const keepSession = (option) => {
				if (sessionShowAll) return true;
				if (assignedSessionKeys.has(sessionIdKey(option.id))) return true;
				if (option.current === true) return true;
				if (option.live !== true) return false;
				const raw = (Array.isArray(sessionSource.flat) ? sessionSource.flat : []).find((item) => item && item.id === option.id);
				return !(raw && raw.origin);
			};
			const visibleOptions = sessionOptions.filter(keepSession);
			const hiddenSessionCount = sessionOptions.length - visibleOptions.length;
			// 活跃会话排前面：用户想给「现在这个会话」指定人设时不用翻半天
			visibleOptions.sort((a, b) => (Number(b.live === true) - Number(a.live === true)));
			const noSessions = visibleOptions.length === 0;

			// 已经单独指定了人设的会话：显示成「会话 → 人设」，可以取消
			const bySession = (persona.bySession && typeof persona.bySession === "object") ? persona.bySession : {};
			const assignedRows = Object.keys(bySession).map((sessionId) => {
				const option = sessionOptions.find((item) => item.id === sessionId);
				const personaId = bySession[sessionId];
				const personaName = (list.find((item) => item.id === personaId) || {}).name || personaId;
				return jsxRuntime.jsxs("li", { style: styles.row, children: [
					jsxRuntime.jsx("span", { style: styles.rowText, children: (option ? option.title : shortSessionId(sessionId) + " " + t("scopeUnknown")) + " → " + personaName }, "persona-assigned-" + sessionId),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => onClearSessionPersona(sessionId),
						children: t("personaSessionNone"),
					}, "persona-assigned-clear-" + sessionId),
				] }, "persona-assigned-row-" + sessionId);
			});

			const rows = list.map((item) => jsxRuntime.jsxs("div", { style: styles.row, children: [
				jsxRuntime.jsx("span", { style: styles.rowText, children: item.name + (item.bundled ? " · " + t("personaBundled") : " · " + t("personaCustom")) }, "persona-name-" + item.id),
				item.id === persona.current
					? jsxRuntime.jsx("span", { style: styles.badgeOn, children: t("personaCurrent") }, "persona-current-" + item.id)
					: jsxRuntime.jsx("button", {
						type: "button",
						style: styles.toggle,
						disabled: busy,
						onClick: () => onUse(item.id),
						children: t("personaUse"),
					}, "persona-use-" + item.id),
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.button,
					disabled: busy,
					onClick: () => onEdit(item.id),
					children: t("personaEdit"),
				}, "persona-edit-" + item.id),
				item.bundled === true
					? null
					: jsxRuntime.jsx("button", {
						type: "button",
						style: styles.dangerButton,
						disabled: busy,
						onClick: () => onDelete(item.id),
						children: t("personaDelete"),
					}, "persona-delete-" + item.id),
			] }, "persona-row-" + item.id));

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("personaTitle") }, "persona-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("personaNote") }, "persona-note"),
				rows.length === 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: t("personaEmpty") }, "persona-empty")
					: jsxRuntime.jsxs("div", { style: styles.list, children: rows }, "persona-list"),
				editing
					? jsxRuntime.jsxs("div", { style: styles.card, children: [
						jsxRuntime.jsxs("label", { style: styles.field, children: [
							jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("personaNewName") }, "persona-name-label"),
							jsxRuntime.jsx("input", {
								type: "text",
								style: styles.input,
								value: draftName,
								disabled: busy,
								onChange: (event) => onDraft({ name: event && event.target ? event.target.value : "" }),
							}, "persona-name-input"),
						] }, "persona-name-field"),
						jsxRuntime.jsxs("label", { style: styles.field, children: [
							jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("personaNewBody") }, "persona-body-label"),
							jsxRuntime.jsx("textarea", {
								style: styles.textarea,
								value: draftText,
								disabled: busy,
								onChange: (event) => onDraft({ text: event && event.target ? event.target.value : "" }),
							}, "persona-body-input"),
						] }, "persona-body-field"),
						jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
							jsxRuntime.jsx("button", {
								type: "button",
								style: styles.primaryButton,
								disabled: busy,
								onClick: () => onSave(),
								children: t("personaSave"),
							}, "persona-save"),
							jsxRuntime.jsx("button", {
								type: "button",
								style: styles.button,
								disabled: busy,
								onClick: () => onEdit(""),
								children: t("close"),
							}, "persona-cancel"),
						] }, "persona-actions"),
					] }, "persona-editor")
					: jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						disabled: busy,
						onClick: () => onEdit("__new__"),
						children: t("personaNew"),
					}, "persona-new"),
				jsxRuntime.jsx("h4", { style: styles.subHeading, children: t("personaSession") }, "persona-session-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("personaSessionHint") }, "persona-session-hint"),
				noSessions ? jsxRuntime.jsx("p", { style: styles.hint, children: t("scopeEmpty") }, "persona-session-empty") : null,
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleMeta, children: hiddenSessionCount > 0 && !sessionShowAll ? hiddenSessionCount + " " + t("personaSessionHidden") : t("personaSessionCount") }, "persona-session-count"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: sessionShowAll ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => setSessionShowAll(!sessionShowAll),
						children: sessionShowAll ? t("scopeOnlyLive") : t("scopeShowAll"),
					}, "persona-session-show-all"),
				] }, "persona-session-tools"),
				assignedRows.length === 0 ? null : jsxRuntime.jsxs("div", { children: [
					jsxRuntime.jsx("p", { style: styles.fieldLabel, children: t("personaAssigned") }, "persona-assigned-label"),
					jsxRuntime.jsx("ul", { style: styles.list, children: assignedRows }, "persona-assigned-list"),
				] }, "persona-assigned"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsxs("select", {
						style: styles.input,
						value: sessionDraft.sessionId || "",
						disabled: busy,
						onChange: (event) => onSessionDraft({ ...sessionDraft, sessionId: event && event.target ? event.target.value : "" }),
						children: [
							jsxRuntime.jsx("option", { value: "", children: t("personaSessionNone") }, "session-none"),
							...visibleOptions.map((option) => jsxRuntime.jsx("option", { value: option.id, children: option.title }, "session-opt-" + option.id)),
						],
					}, "persona-session-select"),
					jsxRuntime.jsxs("select", {
						style: styles.input,
						value: sessionDraft.personaId || "",
						disabled: busy,
						onChange: (event) => onSessionDraft({ ...sessionDraft, personaId: event && event.target ? event.target.value : "" }),
						children: [
							jsxRuntime.jsx("option", { value: "", children: t("personaSessionNone") }, "persona-opt-none"),
							...list.map((item) => jsxRuntime.jsx("option", { value: item.id, children: item.name }, "persona-opt-" + item.id)),
						],
					}, "persona-session-persona-select"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.primaryButton,
						disabled: busy || !sessionDraft.sessionId,
						onClick: onSessionPersona,
						children: t("personaSessionSave"),
					}, "persona-session-save"),
				] }, "persona-session-row"),
			// 养鱼插件同步：开关 + 立即同步 + 状态说明
			jsxRuntime.jsxs("div", {
				style: styles.actionRow,
				children: [
					jsxRuntime.jsx("span", { style: styles.hint, children: t("personaSyncTitle") }, "persona-sync-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: personaSyncOn ? styles.toggleOn : styles.toggle,
						children: personaSyncOn ? t("personaSyncOn") : t("personaSyncOff"),
						onClick: () => onPersonaSync(!personaSyncOn),
					}, "persona-sync-toggle"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.buttonPrimary,
						disabled: busy || !personaSyncOn,
						children: t("personaSyncNow"),
						onClick: onPersonaSyncNow,
					}, "persona-sync-now"),
					jsxRuntime.jsx("span", { style: styles.hint, children: personaSyncText }, "persona-sync-hint"),
				],
			}, "persona-sync-row"),
			// 养鱼插件（dsh-bili-whale）的字段：角色名只读、称呼可改，保存即推送
			jsxRuntime.jsxs("div", {
				style: styles.syncFieldRow,
				children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("personaSyncWhaleName") }, "whale-name-label"),
					jsxRuntime.jsx("input", { type: "text", style: styles.input, value: whaleSync.name ? String(whaleSync.name) : "", placeholder: t("personaSyncWhaleNameEmpty"), readOnly: true, disabled: busy }, "whale-name-input"),
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("personaSyncWhaleOwner") }, "whale-owner-label"),
					jsxRuntime.jsx("input", { type: "text", style: styles.input, value: ownerValue, placeholder: t("personaSyncWhaleOwnerHint"), disabled: busy, onChange: (event) => setOwnerDraft(event && event.target ? event.target.value : "") }, "whale-owner-input"),
					jsxRuntime.jsx("button", { type: "button", style: styles.buttonPrimary, disabled: busy || !personaSyncOn, children: t("personaSyncSave"), onClick: () => onPersonaSync({ enabled: true, ownerTitle: ownerValue }) }, "whale-owner-save"),
				],
			}, "persona-whale-row"),
			// 配置文件读不懂 → 明确说出来，别让老大以为「同步生效了」
			whaleSync.configWritable === false ? jsxRuntime.jsx("div", {
				style: styles.hintWarn,
				children: whaleProblemText,
			}, "persona-whale-config-warn") : null,
			] }, "persona-card");
		}

		/**
		 * 语音与唱歌参数卡片：音色、语速、音调、音量、唱法。
		 */
		function SpeechCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const speech = props.speech || {};
			const sing = speech.sing || {};
			const busy = props.busy === true;
			const onSave = typeof props.onSave === "function" ? props.onSave : () => {};
			const onDraft = typeof props.onDraft === "function" ? props.onDraft : () => {};

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("speechTitle") }, "speech-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("speechNote") }, "speech-note"),
				jsxRuntime.jsxs("label", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("speechVoice") }, "speech-voice-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: speech.voiceId || "",
						placeholder: t("speechVoiceIdPlaceholder"),
						disabled: busy,
						onChange: (event) => onDraft({ voiceId: event && event.target ? event.target.value : "" }),
					}, "speech-voice-id-input"),
				] }, "speech-voice-id-field"),
				jsxRuntime.jsxs("label", { style: styles.field, children: [
					jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("speechVoiceName") }, "speech-voice-name-label"),
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: speech.voiceName || "",
						placeholder: t("speechVoicePlaceholder"),
						disabled: busy,
						onChange: (event) => onDraft({ voiceName: event && event.target ? event.target.value : "" }),
					}, "speech-voice-name-input"),
				] }, "speech-voice-name-field"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("speechRate") }, "speech-rate-label"),
					jsxRuntime.jsx("input", {
						type: "range",
						min: 0.5,
						max: 2,
						step: 0.05,
						value: Number(speech.rate ?? 1),
						style: styles.slider,
						disabled: busy,
						onChange: (event) => onDraft({ rate: Number(event && event.target ? event.target.value : 1) }),
					}, "speech-rate-slider"),
					jsxRuntime.jsx("span", { style: styles.weightValue, children: Number(speech.rate ?? 1).toFixed(2) }, "speech-rate-value"),
				] }, "speech-rate-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("speechPitch") }, "speech-pitch-label"),
					jsxRuntime.jsx("input", {
						type: "range",
						min: 0.5,
						max: 2,
						step: 0.05,
						value: Number(speech.pitch ?? 1),
						style: styles.slider,
						disabled: busy,
						onChange: (event) => onDraft({ pitch: Number(event && event.target ? event.target.value : 1) }),
					}, "speech-pitch-slider"),
					jsxRuntime.jsx("span", { style: styles.weightValue, children: Number(speech.pitch ?? 1).toFixed(2) }, "speech-pitch-value"),
				] }, "speech-pitch-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("speechVolume") }, "speech-volume-label"),
					jsxRuntime.jsx("input", {
						type: "range",
						min: 0,
						max: 1,
						step: 0.05,
						value: Number(speech.volume ?? 0.9),
						style: styles.slider,
						disabled: busy,
						onChange: (event) => onDraft({ volume: Number(event && event.target ? event.target.value : 0.9) }),
					}, "speech-volume-slider"),
					jsxRuntime.jsx("span", { style: styles.weightValue, children: Number(speech.volume ?? 0.9).toFixed(2) }, "speech-volume-value"),
				] }, "speech-volume-row"),
				jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
					jsxRuntime.jsx("span", { style: styles.moduleName, children: t("speechSingEnabled") }, "speech-sing-label"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: sing.enabled === true ? styles.toggleOn : styles.toggle,
						disabled: busy,
						onClick: () => onDraft({ sing: { enabled: sing.enabled !== true } }),
						title: sing.enabled === true ? t("enabledLabel") : t("disabledLabel"),
						"aria-pressed": sing.enabled === true ? "true" : "false",
						children: (sing.enabled === true ? "● " : "○ ") + (sing.enabled === true ? t("enabled") : t("disabled")),
					}, "speech-sing-toggle"),
				] }, "speech-sing-row"),
				sing.enabled === true
					? jsxRuntime.jsxs("div", { style: styles.list, children: [
						jsxRuntime.jsxs("label", { style: styles.field, children: [
							jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("speechSingStyle") }, "speech-sing-style-label"),
							jsxRuntime.jsx("input", {
								type: "text",
								style: styles.input,
								value: sing.style || "",
								placeholder: t("speechSingStylePlaceholder"),
								disabled: busy,
								onChange: (event) => onDraft({ sing: { enabled: true, style: event && event.target ? event.target.value : "" } }),
							}, "speech-sing-style-input"),
						] }, "speech-sing-style-field"),
						jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
							jsxRuntime.jsx("span", { style: styles.moduleName, children: t("speechSingBpm") }, "speech-sing-bpm-label"),
							jsxRuntime.jsx("input", {
								type: "range",
								min: 40,
								max: 240,
								step: 5,
								value: Number(sing.bpm ?? 90),
								style: styles.slider,
								disabled: busy,
								onChange: (event) => onDraft({ sing: { enabled: true, bpm: Number(event && event.target ? event.target.value : 90) } }),
							}, "speech-sing-bpm-slider"),
							jsxRuntime.jsx("span", { style: styles.weightValue, children: String(sing.bpm ?? 90) }, "speech-sing-bpm-value"),
						] }, "speech-sing-bpm-row"),
						jsxRuntime.jsxs("label", { style: styles.field, children: [
							jsxRuntime.jsx("span", { style: styles.fieldLabel, children: t("speechSingKey") }, "speech-sing-key-label"),
							jsxRuntime.jsx("input", {
								type: "text",
								style: styles.input,
								value: sing.key || "",
								placeholder: t("speechSingKeyPlaceholder"),
								disabled: busy,
								onChange: (event) => onDraft({ sing: { enabled: true, key: event && event.target ? event.target.value : "" } }),
							}, "speech-sing-key-input"),
						] }, "speech-sing-key-field"),
					] }, "speech-sing-detail")
					: null,
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.primaryButton,
					disabled: busy,
					onClick: () => onSave(),
					children: t("saved"),
				}, "speech-save"),
			] }, "speech-card");
		}

		/**
		 * 记忆搜索卡片。
		 */
		function MemorySearchCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const busy = props.busy === true;
			const query = typeof props.query === "string" ? props.query : "";
			const onQuery = typeof props.onQuery === "function" ? props.onQuery : () => {};
			const onSearch = typeof props.onSearch === "function" ? props.onSearch : () => {};
			const result = props.result || null;
			const filters = props.filters || { module: "", lifetime: "", pinned: false };
			const onFilter = typeof props.onFilter === "function" ? props.onFilter : () => {};
			const moduleOptions = Array.isArray(props.modules) ? props.modules : ["bottomline", "cognition", "emotion", "instinct"];

			const filterRow = jsxRuntime.jsxs("div", { style: styles.moduleRow, children: [
				jsxRuntime.jsxs("select", {
					style: styles.input,
					value: filters.module || "",
					disabled: busy,
					onChange: (event) => onFilter({ module: event && event.target ? event.target.value : "" }),
					children: [
						jsxRuntime.jsx("option", { value: "", children: t("searchFilterModule") + "：" + t("searchFilterAll") }, "filter-module-all"),
						...moduleOptions.map((id) => jsxRuntime.jsx("option", { value: id, children: labelOf(t, id, props.labels) }, "filter-module-" + id)),
					],
				}, "search-filter-module"),
				jsxRuntime.jsxs("select", {
					style: styles.input,
					value: filters.lifetime || "",
					disabled: busy,
					onChange: (event) => onFilter({ lifetime: event && event.target ? event.target.value : "" }),
					children: [
						jsxRuntime.jsx("option", { value: "", children: t("searchFilterLifetime") + "：" + t("searchFilterAll") }, "filter-life-all"),
						jsxRuntime.jsx("option", { value: "permanent", children: t("lifetimePermanent") }, "filter-life-permanent"),
						jsxRuntime.jsx("option", { value: "temporary", children: t("lifetimeTemporary") }, "filter-life-temporary"),
					],
				}, "search-filter-lifetime"),
				jsxRuntime.jsx("button", {
					type: "button",
					style: filters.pinned ? styles.toggleOn : styles.toggle,
					disabled: busy,
					onClick: () => onFilter({ pinned: !filters.pinned }),
					children: t("searchFilterPinned"),
				}, "search-filter-pinned"),
			] }, "search-filter-row");

			let body = null;
			if (result && Array.isArray(result.hits)) {
				body = result.hits.length === 0
					? jsxRuntime.jsx("p", { style: styles.hint, children: t("searchEmpty") }, "search-empty")
					: jsxRuntime.jsxs("ul", { style: styles.list, children: result.hits.map((hit) => jsxRuntime.jsxs("li", { style: styles.row, children: [
						jsxRuntime.jsx("span", { style: styles.badge, children: labelOf(t, hit.module, props.labels) }, "search-module-" + hit.id),
						jsxRuntime.jsx("span", { style: styles.rowText, children: hit.text }, "search-text-" + hit.id),
						jsxRuntime.jsx("span", { style: styles.badge, children: hit.lifetime === "temporary" ? t("lifetimeTemporary") : t("lifetimePermanent") }, "search-life-" + hit.id),
					] }, "search-hit-" + hit.id)) }, "search-list");
			}

			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("searchTitle") }, "search-heading"),
				jsxRuntime.jsxs("div", { style: styles.searchRow, children: [
					jsxRuntime.jsx("input", {
						type: "text",
						style: styles.input,
						value: query,
						placeholder: t("searchPlaceholder"),
						disabled: busy,
						onChange: (event) => onQuery(event && event.target ? event.target.value : ""),
					}, "search-input"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.primaryButton,
						disabled: busy,
						onClick: onSearch,
						children: t("searchButton"),
					}, "search-button"),
				] }, "search-row"),
				filterRow,
				result
					? jsxRuntime.jsx("p", { style: styles.hint, children: String(result.total ?? 0) + " " + t("searchResult") }, "search-count")
					: null,
				body,
			] }, "search-card");
		}

		/**
		 * 面板主体：设置页与侧边栏浮层共用。
		 */
		/**
		 * 图谱画布：力导向布局 + 绘制。
		 * 卡片和放大视图共用这一份实现，免得两处各画一套、颜色和手感对不上。
		 *
		 * 布局：斥力（互相推开）+ 弹簧（有边相连的拉近）+ 向心力（别飘出画布）。
		 * 观感：节点大小跟着连通度走，边按关系类型分色，hover 时只亮它和它的邻居。
		 */
		function GraphCanvas(props) {
			const canvasRef = react.useRef(null);
			const nodesRef = react.useRef([]);
			const [hover, setHover] = react.useState(null);
			const graph = props.graph;
			const height = props.height || 340;
			const onHoverChange = props.onHoverChange;

			react.useEffect(() => {
				const canvas = canvasRef.current;
				if (!canvas || !graph || !Array.isArray(graph.nodes) || graph.nodes.length === 0) return undefined;
				const ctx = canvas.getContext("2d");
				if (!ctx) return undefined;

				const width = canvas.clientWidth || 640;
				const boxHeight = canvas.clientHeight || height;
				const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
				canvas.width = Math.round(width * dpr);
				canvas.height = Math.round(boxHeight * dpr);
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				const inkColor = (typeof window !== "undefined" && window.getComputedStyle
					? window.getComputedStyle(canvas).color
					: "") || "rgb(120,130,150)";

				// 先算连通度：既用来定节点大小，也用来决定「砍到上限时留谁」。
				// 直接 slice 会随机丢主干，图看起来就散了。
				const degreeOf = new Map();
				for (const edge of graph.edges || []) {
					degreeOf.set(edge.from, (degreeOf.get(edge.from) || 0) + 1);
					degreeOf.set(edge.to, (degreeOf.get(edge.to) || 0) + 1);
				}
				const cap = props.limit || 260;
				const picked = graph.nodes
					.slice()
					.sort((a, b) => (degreeOf.get(b.id) || 0) - (degreeOf.get(a.id) || 0))
					.slice(0, cap);

				const total = Math.max(1, picked.length);
				const nodes = picked.map((node, index) => {
					// 初始位置按黄金角铺开，比等分圆看着自然，也不容易一开始就重叠
					const angle = index * 2.399963;
					const radius = 18 + Math.sqrt(index) * 16;
					const degree = degreeOf.get(node.id) || 0;
					const isEntity = node.type === "entity";
					return {
						id: node.id,
						type: node.type,
						label: node.label || node.id,
						degree,
						radius: isEntity
							? 3.2 + Math.min(5.4, degree * 0.42)
							: 2.4 + Math.min(4.6, degree * 0.5),
						x: width / 2 + Math.cos(angle) * radius,
						y: boxHeight / 2 + Math.sin(angle) * radius,
						vx: 0,
						vy: 0,
					};
				});
				const byId = new Map(nodes.map((node) => [node.id, node]));
				const edgeStyles = {
					mentions: { rgb: "96,132,214", alpha: 0.18 },
					cooccur: { rgb: "150,110,220", alpha: 0.12 },
					supersedes: { rgb: "214,160,80", alpha: 0.4 },
				};
				const edges = (graph.edges || [])
					.map((edge) => {
						const style = edgeStyles[edge.kind] || edgeStyles.mentions;
						return {
							from: byId.get(edge.from),
							to: byId.get(edge.to),
							weight: edge.weight == null ? 0.5 : edge.weight,
							kind: edge.kind,
							rgb: style.rgb,
							alpha: style.alpha,
						};
					})
					.filter((edge) => edge.from && edge.to);
				nodesRef.current = nodes;

				let alive = true;
				let hoverId = null;
				const neighbours = new Map();
				for (const edge of edges) {
					if (!neighbours.has(edge.from.id)) neighbours.set(edge.from.id, new Set());
					if (!neighbours.has(edge.to.id)) neighbours.set(edge.to.id, new Set());
					neighbours.get(edge.from.id).add(edge.to.id);
					neighbours.get(edge.to.id).add(edge.from.id);
				}

				// 布局用「退火」：alpha 逐帧衰减，力也跟着变小，几百帧后彻底静止。
				// 之前每帧都在积分，节点永远在微微抖，看着像一直在快动。
				let alpha = 1;
				const step = () => {
					if (!alive) return;
					alpha *= 0.985;
					for (let i = 0; i < nodes.length; i++) {
						for (let j = i + 1; j < nodes.length; j++) {
							const a = nodes[i];
							const b = nodes[j];
							let dx = b.x - a.x;
							let dy = b.y - a.y;
							let dist = Math.sqrt(dx * dx + dy * dy);
							if (dist < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; dist = 1; }
							const force = (1100 / (dist * dist)) * alpha;
							const fx = (dx / dist) * force;
							const fy = (dy / dist) * force;
							a.vx -= fx; a.vy -= fy;
							b.vx += fx; b.vy += fy;
						}
					}
					for (const edge of edges) {
						const dx = edge.to.x - edge.from.x;
						const dy = edge.to.y - edge.from.y;
						const dist = Math.max(0.01, Math.sqrt(dx * dx + dy * dy));
						const force = (dist - 64) * 0.011 * (0.35 + edge.weight) * alpha;
						const fx = (dx / dist) * force;
						const fy = (dy / dist) * force;
						edge.from.vx += fx; edge.from.vy += fy;
						edge.to.vx -= fx; edge.to.vy -= fy;
					}
					for (const node of nodes) {
						node.vx += (width / 2 - node.x) * 0.011 * alpha;
						node.vy += (boxHeight / 2 - node.y) * 0.011 * alpha;
						node.vx *= 0.82;
						node.vy *= 0.82;
						node.x += node.vx;
						node.y += node.vy;
						// 别让节点黏在边上
						node.x = Math.max(6, Math.min(width - 6, node.x));
						node.y = Math.max(6, Math.min(boxHeight - 6, node.y));
					}

					draw();
					// 退火到底就停帧：之后只有 hover 变化才重绘，不再空转
					if (alpha > 0.02) window.requestAnimationFrame(step);
				};

				const draw = () => {
					ctx.clearRect(0, 0, width, boxHeight);
					const focusId = hoverId;
					const focused = focusId ? neighbours.get(focusId) : null;

					for (const edge of edges) {
						const active = focusId ? (edge.from.id === focusId || edge.to.id === focusId) : false;
						const dimmed = focusId && !active;
						ctx.beginPath();
						ctx.moveTo(edge.from.x, edge.from.y);
						ctx.lineTo(edge.to.x, edge.to.y);
						ctx.strokeStyle = "rgba(" + edge.rgb + "," + (dimmed ? 0.03 : (active ? 0.85 : edge.alpha + edge.weight * 0.25)) + ")";
						ctx.lineWidth = dimmed ? 0.5 : 0.6 + edge.weight * 1.3;
						ctx.stroke();
					}

					for (const node of nodes) {
						const isEntity = node.type === "entity";
						const isHovered = focusId === node.id;
						const isNeighbour = focused ? focused.has(node.id) : false;
						const dimmed = focusId && !isHovered && !isNeighbour;
						ctx.beginPath();
						ctx.arc(node.x, node.y, node.radius + (isHovered ? 1.6 : 0), 0, Math.PI * 2);
						ctx.fillStyle = isEntity
							? "rgba(236,146,42," + (dimmed ? 0.12 : isHovered ? 1 : 0.9) + ")"
							: "rgba(52,108,240," + (dimmed ? 0.12 : isHovered ? 1 : 0.85) + ")";
						ctx.fill();
						if (isHovered || isNeighbour) {
							ctx.beginPath();
							ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
							ctx.strokeStyle = isEntity ? "rgba(236,146,42,0.4)" : "rgba(52,108,240,0.4)";
							ctx.lineWidth = 1.2;
							ctx.stroke();
						}
						// 只给「重要的」和「hover 的」画名字，否则 200 多个标签糊成一团
						if (!dimmed && (isHovered || isNeighbour || node.degree >= 6)) {
							ctx.font = (isHovered ? "600 11px" : "10px") + " system-ui, -apple-system, sans-serif";
							ctx.textAlign = "center";
							ctx.textBaseline = "top";
							// canvas 里用不了 CSS 变量，直接取元素继承下来的文字色，深浅主题都能看
							ctx.fillStyle = inkColor;
							ctx.globalAlpha = isHovered ? 1 : 0.62;
							const label = node.label.length > 14 ? node.label.slice(0, 13) + "…" : node.label;
							ctx.fillText(label, node.x, node.y + node.radius + 3);
							ctx.globalAlpha = 1;
						}
					}
				};

				window.requestAnimationFrame(step);

				// hover 状态从外部也能读到（画布里用局部变量，避免每帧 setState）
				const onMove = (event) => {
					const rect = canvas.getBoundingClientRect();
					const x = event.clientX - rect.left;
					const y = event.clientY - rect.top;
					let best = null;
					let bestDist = 14;
					for (const node of nodes) {
						const dist = Math.hypot(node.x - x, node.y - y);
						if (dist < bestDist) { bestDist = dist; best = node; }
					}
					hoverId = best ? best.id : null;
					setHover(best ? { label: best.label, type: best.type, degree: best.degree } : null);
					if (typeof onHoverChange === "function") onHoverChange(best);
					// 退火结束后 rAF 已经停了，hover 变化要自己补一帧
					draw();
				};
				const onLeave = () => {
					hoverId = null;
					setHover(null);
					if (typeof onHoverChange === "function") onHoverChange(null);
					draw();
				};
				canvas.addEventListener("mousemove", onMove);
				canvas.addEventListener("mouseleave", onLeave);

				return () => {
					alive = false;
					canvas.removeEventListener("mousemove", onMove);
					canvas.removeEventListener("mouseleave", onLeave);
				};
			}, [graph, height, props.limit]);

			return jsxRuntime.jsx("canvas", {
				ref: canvasRef,
				style: {
					width: "100%",
					height: height + "px",
					display: "block",
					borderRadius: "10px",
					background: "var(--dsw-alias-state-background-secondary, rgba(127,127,127,0.06))",
					border: "1px solid var(--dsw-alias-border-l2)",
					cursor: "crosshair",
				},
			}, "graph-canvas");
		}

		/**
		 * 记忆图谱卡片：把共享大脑里的记忆画成一张有节点、有边的网。
		 *
		 * 下半部分是「归档候选」——够久没人命中、图上也几乎没人理的记忆。
		 * 归档**只打标记不删文本**，随时能恢复。
		 */
		function MemoryGraphCard(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const [graph, setGraph] = react.useState(null);
			const [status, setStatus] = react.useState("idle");
			const [candidates, setCandidates] = react.useState([]);
			const [picked, setPicked] = react.useState([]);
			const [hover, setHover] = react.useState(null);
			const [note, setNote] = react.useState("");
			const [expanded, setExpanded] = react.useState(false);
			const [filter, setFilter] = react.useState("all");

			const load = react.useCallback((rebuild) => {
				setStatus("loading");
				fetchGraph(rebuild === true)
					.then((value) => {
						setGraph(value && value.graph ? value.graph : null);
						if (value && Array.isArray(value.candidates)) setCandidates(value.candidates);
						setStatus("ready");
					})
					.catch(() => setStatus("error"));
			}, []);

			react.useEffect(() => {
				load(false);
			}, [load]);

			// 点「放大查看」时把这张卡滚进视野，不然窗口高的时候按钮在上面、图在下面
			const cardRef = react.useRef(null);
			const toggleExpand = react.useCallback(() => {
				setExpanded((previous) => {
					const next = !previous;
					if (next && cardRef.current && typeof cardRef.current.scrollIntoView === "function") {
						setTimeout(() => cardRef.current.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
					}
					return next;
				});
			}, []);

			const toggle = react.useCallback((id) => {
				setPicked((previous) => previous.includes(id) ? previous.filter((x) => x !== id) : previous.concat(id));
			}, []);

			const archive = react.useCallback(() => {
				if (picked.length === 0) return;
				postMutate({ action: "archiveItems", ids: picked })
					.then(() => {
						setNote("已归档 " + picked.length + " 条（文本仍在库里，可恢复）");
						setPicked([]);
						load(true);
					})
					.catch((error) => setNote(error && error.message ? error.message : "归档失败"));
			}, [picked, load]);

			// 2026-11-06 修：以前只有「归档」没有「恢复」——
			// 服务端 restoreItems 一直是好的，界面上却找不到入口。
			const [archived, setArchived] = react.useState(null);
			const loadArchived = react.useCallback(() => {
				postMutate({ action: "searchMemory", query: "", archived: true, limit: 200 })
					.then((value) => setArchived(value && Array.isArray(value.hits) ? value.hits : []))
					.catch((error) => setNote(error && error.message ? error.message : "读取归档失败"));
			}, []);
			const restore = react.useCallback((ids) => {
				if (!Array.isArray(ids) || ids.length === 0) return;
				postMutate({ action: "restoreItems", ids })
					.then(() => {
						setNote("已恢复 " + ids.length + " 条");
						setArchived((previous) => (previous || []).filter((item) => !ids.includes(item.id)));
						load(true);
					})
					.catch((error) => setNote(error && error.message ? error.message : "恢复失败"));
			}, [load]);

			// 类型筛选：只看记忆时边自然全断（记忆之间本来就靠实体连着），这里如实呈现
			const view = (() => {
				if (!graph) return null;
				if (filter === "all") return graph;
				const nodes = (graph.nodes || []).filter((node) => node.type === filter);
				const keep = new Set(nodes.map((node) => node.id));
				const edges = (graph.edges || []).filter((edge) => keep.has(edge.from) && keep.has(edge.to));
				return Object.assign({}, graph, { nodes, edges });
			})();

			const stats = graph && graph.stats ? graph.stats : {};
			const chips = [
				{ key: "all", label: "全部" },
				{ key: "memory", label: "只看记忆" },
				{ key: "entity", label: "只看实体" },
			];
			const chipStyle = (active) => ({
				fontSize: "12px",
				padding: "3px 11px",
				borderRadius: "999px",
				cursor: "pointer",
				userSelect: "none",
				border: "1px solid " + (active ? "var(--dsw-alias-state-border-default, rgba(127,127,127,0.32))" : "transparent"),
				background: active ? "var(--dsw-alias-state-background-secondary, rgba(127,127,127,0.1))" : "transparent",
				color: active ? "var(--dsw-alias-label-primary)" : "var(--dsw-alias-label-tertiary)",
			});

			return jsxRuntime.jsxs("div", { ref: cardRef, style: styles.card, children: [
				jsxRuntime.jsxs("div", { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }, children: [
					jsxRuntime.jsx("h3", { style: Object.assign({}, styles.subHeading, { margin: 0 }), children: "记忆图谱" }, "graph-heading"),
					jsxRuntime.jsx("span", { style: styles.hint, children: (stats.memories || 0) + " 条记忆 · " + (stats.entities || 0) + " 个实体 · " + (stats.edges || 0) + " 条边" }, "graph-stats"),
					jsxRuntime.jsx("span", { style: { flex: "1 1 auto" } }, "graph-spacer"),
					jsxRuntime.jsx("button", { type: "button", style: styles.primaryButton, onClick: toggleExpand, children: expanded ? "收起 ⤡" : "放大查看 ⤢" }, "graph-expand"),
				] }, "graph-title"),
				jsxRuntime.jsx("p", { style: styles.hint, children: "蓝点是记忆，橙点是实体；点越大说明连的人越多，线越粗关系越近。鼠标停上去只亮它和它的邻居。" }, "graph-hint"),
				jsxRuntime.jsxs("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap" }, children: chips.map((chip) =>
					jsxRuntime.jsx("span", {
						style: chipStyle(filter === chip.key),
						onClick: () => setFilter(chip.key),
						children: chip.label,
					}, "graph-chip-" + chip.key)
				) }, "graph-chips"),
				status === "loading"
					? jsxRuntime.jsx("p", { style: styles.hint, children: "正在建图…" }, "graph-loading")
					: view && Array.isArray(view.nodes) && view.nodes.length > 0
						? jsxRuntime.jsx(GraphCanvas, {
							graph: view,
							height: expanded ? Math.max(420, Math.round((typeof window !== "undefined" ? window.innerHeight : 900) * 0.62)) : 340,
							limit: expanded ? 420 : 240,
						}, "graph-canvas-wrap")
						: jsxRuntime.jsx("p", { style: styles.hint, children: filter === "all" ? "还没有图谱数据，点下面的「重建图谱」试试。" : "这个筛选下没有节点。" }, "graph-empty"),
				jsxRuntime.jsx("p", { style: styles.hint, children: hover ? "▸ " + hover.label + (hover.type === "entity" ? "（实体）" : "（记忆）") + " · 连了 " + hover.degree + " 条" : "鼠标移到节点上看名字" }, "graph-hover"),
				jsxRuntime.jsxs("div", { style: styles.actionRow, children: [
					jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: () => load(false), children: "刷新" }, "graph-refresh"),
					jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: () => load(true), children: "重建图谱" }, "graph-rebuild"),
				] }, "graph-actions"),
				jsxRuntime.jsx("h4", { style: styles.subHeading, children: "归档候选（" + candidates.length + "）" }, "archive-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: "够久没被召回、图上也几乎没人理的记忆。归档只打标记，文本不会被删，也不再进入召回，随时可恢复。" }, "archive-hint"),
				jsxRuntime.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: "4px", maxHeight: "180px", overflowY: "auto" }, children: candidates.map((item) =>
					jsxRuntime.jsxs("label", { style: { display: "flex", gap: "8px", alignItems: "flex-start", fontSize: "12px", padding: "3px 4px", borderRadius: "6px", cursor: "pointer" }, children: [
						jsxRuntime.jsx("input", { type: "checkbox", checked: picked.includes(item.id), onChange: () => toggle(item.id) }, "cand-check-" + item.id),
						jsxRuntime.jsx("span", { style: { flex: "1 1 auto" }, children: item.text }, "cand-text-" + item.id),
						jsxRuntime.jsx("span", { style: styles.hint, children: item.reason }, "cand-reason-" + item.id),
					]}, "cand-" + item.id)
				) }, "archive-list"),
				jsxRuntime.jsxs("div", { style: styles.actionRow, children: [
					jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: archive, disabled: picked.length === 0, children: "归档选中的（" + picked.length + "）" }, "archive-btn"),
					note ? jsxRuntime.jsx("span", { style: styles.hint, children: note }, "archive-note") : null,
				] }, "archive-actions"),
				jsxRuntime.jsxs("div", { style: styles.actionRow, children: [
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.button,
						onClick: loadArchived,
						children: archived ? "刷新已归档（" + archived.length + "）" : "查看已归档",
					}, "archived-load"),
					archived && archived.length > 0
						? jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: () => restore(archived.map((item) => item.id)), children: "全部恢复" }, "archived-restore-all")
						: null,
				] }, "archived-actions"),
				archived
					? (archived.length === 0
						? jsxRuntime.jsx("p", { style: styles.hint, children: "还没有归档的记忆。" }, "archived-empty")
						: jsxRuntime.jsx("div", { style: { display: "flex", flexDirection: "column", gap: "4px", maxHeight: "180px", overflowY: "auto" }, children: archived.map((item) =>
							jsxRuntime.jsxs("div", { style: { display: "flex", gap: "8px", alignItems: "flex-start", fontSize: "12px", padding: "3px 4px" }, children: [
								jsxRuntime.jsx("span", { style: { flex: "1 1 auto" }, children: item.text }, "archived-text-" + item.id),
								jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: () => restore([item.id]), children: "恢复" }, "archived-restore-" + item.id),
							]}, "archived-" + item.id)
						) }, "archived-list"))
					: null,
			] }, "memory-graph-card");
		}

		/**
		 * 修仙境界卡片（2026-12-02）。
		 *
		 * 六维、进度、瓶颈全部由服务端 `cultivation.js` 算好（注入段落用的是同一份结果），
		 * 前端只负责画出来 —— 面板、输入框徽章、注入提示词三处口径永远一致。
		 */
		function CultivationCard(props) {
			const cultivation = props.cultivation || null;
			if (!cultivation || !cultivation.realm) return null;
			const metrics = cultivation.metrics || {};
			const gaps = Array.isArray(cultivation.gaps) ? cultivation.gaps : [];
			const next = cultivation.next || null;
			const progress = Math.max(0, Math.min(100, Math.round(Number(cultivation.progress) || 0)));
			const dims = [["memory", "记"], ["knowledge", "知"], ["links", "联"], ["insight", "觉"], ["voice", "行"], ["forge", "悟"]];
			return jsxRuntime.jsxs("div", { style: styles.card, children: [
				jsxRuntime.jsxs("div", { style: styles.cardHead, children: [
					jsxRuntime.jsx("span", { children: "境界" }, "cultivation-title"),
					jsxRuntime.jsx("span", { style: styles.cardHeadNote, children: next ? `${next.label} 还差 ${100 - progress}%` : "已到顶" }, "cultivation-next"),
				] }, "cultivation-head"),
				jsxRuntime.jsx("p", { style: { ...styles.hint, margin: "2px 0 6px", fontSize: "14px" }, children: cultivation.realm }, "cultivation-realm"),
				jsxRuntime.jsx("div", { style: { height: "6px", borderRadius: "3px", background: "rgba(127,127,127,0.25)" }, children:
					jsxRuntime.jsx("div", { style: { width: `${progress}%`, height: "100%", borderRadius: "3px", background: "rgba(120,170,255,0.85)" } }, "cultivation-bar") }, "cultivation-track"),
				jsxRuntime.jsx("p", { style: { ...styles.hint, margin: "6px 0 2px" }, children: dims.map(([key, label]) => `${label} ${Number(metrics[key]) || 0}`).join(" · ") }, "cultivation-metrics"),
				gaps.length === 0
					? null
					: jsxRuntime.jsx("p", { style: { ...styles.hint, margin: 0 }, children: `突破卡在：${gaps.map((gap) => gap.text).join("、")}` }, "cultivation-gaps"),
			] }, "cultivation-card");
		}

		function BrainPanel(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			const [state, setState] = react.useState({ status: "loading" });
			const [busy, setBusy] = react.useState(false);
			const [message, setMessage] = react.useState(null);
			const [pending, setPending] = react.useState(null);
			const [voiceDraft, setVoiceDraft] = react.useState(null);
			const [speechDraft, setSpeechDraft] = react.useState(null);
			const [personaDraft, setPersonaDraft] = react.useState(null);
			const [personaEditing, setPersonaEditing] = react.useState("");
			const [searchQuery, setSearchQuery] = react.useState("");
			const [searchResult, setSearchResult] = react.useState(null);
			const [searchFilters, setSearchFilters] = react.useState({ module: "", lifetime: "", pinned: false });
			const [emojiDraft, setEmojiDraft] = react.useState(null);
			const [emojiMinutes, setEmojiMinutes] = react.useState(null);
			const [proactiveMinutes, setProactiveMinutes] = react.useState(null);
			const [moodDriveDraft, setMoodDriveDraft] = react.useState(null);
			const [sessionPersonaDraft, setSessionPersonaDraft] = react.useState({ sessionId: "", personaId: "" });
			const [defaultEmoji, setDefaultEmoji] = react.useState(null);
			const [manualSession, setManualSession] = react.useState("");
			const [remoteSyncDraft, setRemoteSyncDraft] = react.useState(null);
			const [moodDraft, setMoodDraft] = react.useState(null);
			// 会话选择默认只看「现在活着的」：以前把整份历史会话全铺出来，
			// 用户明明只开着一个会话，却看到十几个可以勾选的条目。
			const [scopeShowAll, setScopeShowAll] = react.useState(false);

			const load = react.useCallback(() => {
				setState({ status: "loading" });
				fetchStatus()
					.then((value) => setState({ status: "ready", value }))
					.catch((error) => setState({ status: "error", message: error && error.message ? error.message : String(error) }));
			}, []);

			react.useEffect(() => { load(); }, [load]);

			const run = react.useCallback((payload, note) => {
				setBusy(true);
				setMessage(null);
				postMutate(payload)
					.then((value) => {
						setState({ status: "ready", value });
						setMessage({ kind: "ok", text: note || t("saved") });
					})
					.catch((error) => setMessage({ kind: "error", text: error && error.message ? error.message : String(error) }))
					.then(() => setBusy(false));
			}, [t]);

			// 改完数据后重新拉一次快照（加知识、学网页之后条数要跟着变）。
			const reload = react.useCallback(() => {
				fetchStatus()
					.then((value) => setState({ status: "ready", value }))
					.catch(() => {});
			}, []);

			const onWeight = react.useCallback((id, weight) => {
				// 拖动过程中不请求；松手才提交。`onChange` 每次像素移动都会触发。
				setPending({ id, weight });
			}, []);

			const commitWeight = react.useCallback(() => {
				if (!pending) return;
				const { id, weight } = pending;
				setPending(null);
				run({ action: "setWeight", module: id, weight });
			}, [pending, run]);

			react.useEffect(() => {
				if (!pending) return undefined;
				const timer = setTimeout(commitWeight, 220);
				return () => clearTimeout(timer);
			}, [pending, commitWeight]);

			const onToggle = react.useCallback((id, enabled) => {
				// 2026-11-09：自主学习的开关走自己的 action（setLearning），
				// 它存在独立的 kv 键里，不属于模块桶，走 setEnabled 会被丢掉。
				if (id === "learning") {
					run({ action: "setLearning", config: { enabled } }, enabled ? t("learningOnNote") : t("learningOffNote"));
					return;
				}
				run({ action: "setEnabled", module: id, enabled });
			}, [run, t]);

			// 清空是不可逆的：先点一下变成「确认清空？」，再点一下才真清。
			// 不弹 window.confirm —— 插件界面跑在 webview 里，confirm 未必可用。
			const [pendingClear, setPendingClear] = react.useState("");
			const clearTimer = react.useRef(null);
			const armClear = react.useCallback((id) => {
				setPendingClear(id || "__all__");
				if (clearTimer.current) clearTimeout(clearTimer.current);
				clearTimer.current = setTimeout(() => setPendingClear(""), 4000);
			}, []);
			const onClear = react.useCallback((id) => {
				const key = id || "__all__";
				if (pendingClear !== key) {
					armClear(id);
					return;
				}
				if (clearTimer.current) clearTimeout(clearTimer.current);
				setPendingClear("");
				run(id ? { action: "clear", module: id } : { action: "clear" });
			}, [armClear, pendingClear, run]);

			const onVoice = react.useCallback((patch, commit) => {
				setVoiceDraft((previous) => {
					const base = previous || (state.value && state.value.voice ? state.value.voice.style : {}) || {};
					const next = { ...base, ...patch };
					if (commit === true) {
						run({ action: "setVoice", ...next });
						return next;
					}
					return next;
				});
			}, [state.value, run]);

			const [manualDraft, setManualDraft] = react.useState("");
			const latestRef = react.useRef([]);
			const modulesRef = react.useRef({});

			const onManualAdd = react.useCallback(() => {
				const text = manualDraft.trim();
				if (!text) return;
				run({ action: "addItem", module: "bottomline", text, pinned: true, lifetime: "permanent" });
				setManualDraft("");
			}, [manualDraft, run]);

			const onManualPin = react.useCallback((id, pinned) => {
				run({ action: "pinItem", module: "bottomline", id, pinned });
			}, [run]);

			const onManualRemove = react.useCallback((id) => {
				run({ action: "removeItem", module: "bottomline", id });
			}, [run]);

			const onLifetime = react.useCallback((id, lifetime) => {
				const entry = (latestRef.current || []).find((item) => item.id === id);
				run({ action: "setLifetime", module: entry ? entry.module : "cognition", id, lifetime });
			}, [run]);

			const onScope = react.useCallback((scope) => {
				run({ action: "setAgentiveScope", scope });
			}, [run]);

			const onSpeechDraft = react.useCallback((patch) => {
				setSpeechDraft((previous) => {
					const base = previous || (state.value && state.value.speech) || {};
					const next = { ...base, ...patch };
					if (patch && patch.sing) next.sing = { ...(base.sing || {}), ...patch.sing };
					return next;
				});
			}, [state.value]);

			const onSpeechSave = react.useCallback(() => {
				setSpeechDraft((previous) => {
					const base = previous || (state.value && state.value.speech) || {};
					run({ action: "setSpeech", ...base });
					return base;
				});
			}, [state.value, run]);

			const onPersonaUse = react.useCallback((id) => {
				run({ action: "selectPersona", id });
			}, [run]);

			const onPersonaEdit = react.useCallback((id) => {
				const list = (state.value && state.value.persona && state.value.persona.list && state.value.persona.list.list) || [];
				if (!id || id === "__new__") {
					setPersonaEditing("__new__");
					setPersonaDraft({ name: "", text: "" });
					return;
				}
				const found = list.find((item) => item.id === id);
				setPersonaEditing(id);
				setPersonaDraft({ name: found ? found.name : "", text: found && found.text ? found.text : "" });
			}, [state.value]);

			const onPersonaDraft = react.useCallback((patch) => {
				setPersonaDraft((previous) => ({ name: "", text: "", ...(previous || {}), ...patch }));
			}, []);

			const onPersonaSave = react.useCallback(() => {
				const draft = personaDraft || { name: "", text: "" };
				const name = String(draft.name || "").trim();
				const text = String(draft.text || "").trim();
				if (!name || !text) return;
				const payload = personaEditing && personaEditing !== "__new__"
					? { action: "savePersona", id: personaEditing, name, text }
					: { action: "savePersona", name, text };
				run(payload);
				setPersonaEditing("");
				setPersonaDraft(null);
			}, [personaDraft, personaEditing, run]);

			// 养鱼插件同步（0.9.11）
			const onPersonaSync = react.useCallback((payload) => {
				if (payload && typeof payload === "object") {
					run({ action: "setPersonaSync", ...payload });
					return;
				}
				run({ action: "setPersonaSync", enabled: payload === true });
			}, [run]);
			const onPersonaSyncNow = react.useCallback(() => {
				run({ action: "syncPersonaNow" });
			}, [run]);
			const onPersonaDelete = react.useCallback((id) => {
				run({ action: "deletePersona", id });
			}, [run]);

			const onWindow = react.useCallback((patch) => {
				const current = (modulesRef.current && modulesRef.current.agentive && modulesRef.current.agentive.timeWindow) || { enabled: false, start: "09:00", end: "23:00" };
				const next = { ...current, ...patch };
				run({ action: "setAgentiveTimeWindow", enabled: next.enabled === true, start: next.start, end: next.end });
			}, [run]);

			const onEmojiDraft = react.useCallback((patch) => {
				setEmojiDraft((previous) => ({ dir: "", name: "", value: "", ...(previous || {}), ...patch }));
			}, []);

			const onEmojiSaveDir = react.useCallback(() => {
				setEmojiDraft((previous) => {
					const draft = previous || {};
					run({ action: "setEmojiDir", dir: String(draft.dir || "").trim() });
					return draft;
				});
			}, [run]);

			const onEmojiToggleAuto = react.useCallback((enabled) => {
				run({ action: "setEmojiAuto", enabled: enabled === true });
			}, [run]);

			const onEmojiInterval = react.useCallback((minutes) => {
				const value = Number(minutes);
				if (!Number.isFinite(value) || value <= 0) {
					setMessage({ kind: "error", text: t("emojiInterval") + " > 0" });
					return;
				}
				setEmojiMinutes(null);
				run({ action: "setEmojiAuto", enabled: true, intervalMinutes: value });
			}, [run, t]);

			const onEmojiRescan = react.useCallback(() => {
				run({ action: "rescanEmoji" });
			}, [run]);

			// 阶段 B：语义表情（按心情挑 key）
			const onEmojiSemantic = react.useCallback((patch) => {
				run({ action: "setEmojiSemantic", ...(patch || {}) });
			}, [run]);
			// 跨机同步
			const onRemoteSyncDraft = react.useCallback((patch) => {
				setRemoteSyncDraft((previous) => ({ ...(previous || {}), ...(patch || {}) }));
			}, []);

			const onRemoteSync = react.useCallback((patch) => {
				setRemoteSyncDraft(null);
				run({ action: "setRemoteSync", ...(patch || {}) });
			}, [run]);

			const onRemoteSyncSave = react.useCallback((form) => {
				const data = form || {};
				const minutes = Number(data.minutes);
				const patch = {
					repo: String(data.repo || "").trim(),
					branch: String(data.branch || "").trim() || "main",
				};
				if (Number.isFinite(minutes) && minutes > 0) patch.intervalMinutes = minutes;
				if (String(data.token || "").trim()) patch.token = String(data.token).trim();
				setRemoteSyncDraft(null);
				run({ action: "setRemoteSync", ...patch });
			}, [run]);

			const onSyncNow = react.useCallback(() => {
				run({ action: "syncNow" });
			}, [run]);

			const onProactiveInterval = react.useCallback((minutes) => {
				const value = Number(minutes);
				if (!Number.isFinite(value) || value <= 0) {
					setMessage({ kind: "error", text: t("proactiveInterval") + " > 0" });
					return;
				}
				setProactiveMinutes(null);
				run({ action: "setAgentiveInterval", intervalMinutes: value });
			}, [run, t]);

			const onProactiveNow = react.useCallback(() => {
				run({ action: "runProactive" });
			}, [run]);

			// ── 心情驱动（自动互动的一部分）──────────────────────────
			const onMoodDrive = react.useCallback((patch) => {
				setMoodDriveDraft(null);
				run({ action: "setAgentiveMood", ...(patch || {}) });
			}, [run]);

			const onMoodDriveDraft = react.useCallback((patch) => {
				setMoodDriveDraft((previous) => ({ ...(previous || {}), ...patch }));
			}, []);

			// ── 心情（mood）──────────────────────────────────────────
			const onMoodToggle = react.useCallback((enabled) => {
				run({ action: "setMoodConfig", enabled: enabled === true });
			}, [run]);

			const onMoodDraft = react.useCallback((key, value) => {
				setMoodDraft((previous) => ({ ...(previous || {}), [key]: value }));
			}, []);

			const onMoodSave = react.useCallback((patch) => {
				setMoodDraft(null);
				run({ action: "setMoodConfig", ...(patch || {}) });
			}, [run]);

			const onMoodReset = react.useCallback((sessionId) => {
				run({ action: "resetMood", sessionId: sessionId || "" });
			}, [run]);

			const onEmojiAdd = react.useCallback(() => {
				setEmojiDraft((previous) => {
					const draft = previous || {};
					const name = String(draft.name || "").trim();
					const value = String(draft.value || "").trim();
					if (!name || !value) return draft;
					run({ action: "addEmoji", name, value });
					return { dir: draft.dir || "", name: "", value: "" };
				});
			}, [run]);

			const onRefreshSessions = react.useCallback(() => {
				setBusy(true);
				setMessage(null);
				postMutate({ action: "refreshSessions" })
					.then((value) => {
						setState({ status: "ready", value });
						const snapshot = (value && value.sessions) || {};
						setMessage({ kind: "ok", text: t("scopeRefresh") + "：" + String(snapshot.total ?? 0) + " " + t("scopeCount") });
					})
					.catch((error) => setMessage({ kind: "error", text: error && error.message ? error.message : String(error) }))
					.then(() => setBusy(false));
			}, [t]);

			const onClearSessionPersona = react.useCallback((sessionId) => {
				run({ action: "setSessionPersona", sessionId, id: "" });
			}, [run]);

			const onDefaultEmoji = react.useCallback((value) => {
				setDefaultEmoji(String(value || ""));
			}, []);

			const onDefaultEmojiCommit = react.useCallback(() => {
				run({ action: "setVoice", emoji: defaultEmoji === null ? "" : defaultEmoji });
				setDefaultEmoji(null);
			}, [defaultEmoji, run]);

			const onManualSessionAdd = react.useCallback(() => {
				const id = String(manualSession || "").trim();
				if (!id) return;
				const current = (modulesRef.current && modulesRef.current.agentive) || {};
				const selected = Array.isArray(current.sessionIds) ? current.sessionIds.slice() : [];
				const key = sessionIdKey(id);
				if (!selected.some((existing) => sessionIdKey(existing) === key)) selected.push(id);
				setManualSession("");
				run({ action: "setAgentiveScope", scope: "session", sessionIds: selected });
			}, [manualSession, run]);

			const onSessionPersona = react.useCallback(() => {
				const draft = sessionPersonaDraft || { sessionId: "", personaId: "" };
				if (!draft.sessionId) return;
				run({ action: "setSessionPersona", sessionId: draft.sessionId, id: draft.personaId || "" });
			}, [sessionPersonaDraft, run]);

			const onSearchFilter = react.useCallback((patch) => {
				setSearchFilters((previous) => ({ ...(previous || {}), ...patch }));
			}, []);

			const onSearch = react.useCallback(() => {
				setBusy(true);
				const filters = searchFilters || {};
				const payload = { action: "searchMemory", query: searchQuery, limit: 30 };
				if (filters.module) payload.module = filters.module;
				if (filters.lifetime) payload.lifetime = filters.lifetime;
				if (filters.pinned) payload.pinned = true;
				postMutate(payload)
					.then((value) => setSearchResult(value && value.result ? value.result : { total: 0, hits: [] }))
					.catch((error) => setMessage({ kind: "error", text: error && error.message ? error.message : String(error) }))
					.then(() => setBusy(false));
			}, [searchQuery, searchFilters]);

			const onToggleSession = react.useCallback((sessionId, explicitNext) => {
				// 2026-11-18：界面已经按「这次渲染的选中列表」算好了就直接用，
				// 避免回头读 modulesRef（请求没回来之前那里还是旧值，连点就会算成原样）。
				let selected;
				if (Array.isArray(explicitNext)) {
					selected = explicitNext.slice();
				} else {
					const current = (modulesRef.current && modulesRef.current.agentive) || {};
					selected = Array.isArray(current.sessionIds) ? current.sessionIds.slice() : [];
					// 按「去掉 session- 前缀」比较：同一条会话的两种 id 写法不能变成两条
					const key = sessionIdKey(sessionId);
					const index = selected.findIndex((id) => sessionIdKey(id) === key);
					if (index >= 0) selected.splice(index, 1);
					else selected.push(sessionId);
				}
				run({ action: "setAgentiveScope", scope: "session", sessionIds: selected });
			}, [run]);

			if (state.status === "loading") {
				return jsxRuntime.jsx("div", { style: styles.section, children: jsxRuntime.jsx("p", { style: styles.hint, children: t("loading") }, "loading") });
			}
			if (state.status === "error") {
				return jsxRuntime.jsxs("div", { style: styles.section, children: [
					jsxRuntime.jsx("p", { style: styles.messageError, children: state.message || t("failed") }, "error-text"),
					jsxRuntime.jsx("button", { type: "button", style: styles.button, onClick: load, children: t("refresh") }, "retry"),
				] }, "error");
			}

			const value = state.value;
			const modules = value.modules || {};
			const labels = value.labels || {};
			const profiles = value.profiles || {};
			const memoryModules = Array.isArray(value.memoryModules) ? value.memoryModules : ["bottomline", "cognition", "emotion", "instinct"];
			const voice = { ...(value.voice || {}), style: voiceDraft || (value.voice && value.voice.style) || {} };
			const latest = value.memory && Array.isArray(value.memory.latest) ? value.memory.latest : [];
			latestRef.current = latest;
			modulesRef.current = modules;
			const sessions = value.sessions || { workspaces: [] };
			const bottomline = modules.bottomline || { items: [], count: 0, avgWeight: 0, top: [] };

			return jsxRuntime.jsxs("div", { style: styles.section, children: [
				message === null
					? null
					: jsxRuntime.jsx("p", { style: message.kind === "ok" ? styles.messageOk : styles.messageError, children: message.text }, "message"),
				jsxRuntime.jsx(CultivationCard, { cultivation: value.cultivation }, "cultivation-card"),
				jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("modulesTitle") }, "modules-heading"),
				jsxRuntime.jsxs("div", { style: styles.list, children: memoryModules.map((id) => jsxRuntime.jsx(ModuleCard, {
					id,
					module: modules[id] || { enabled: true, weight: 0.5, count: 0, avgWeight: 0, top: [] },
					labels,
					profiles,
					busy,
					canClear: true,
					pendingClear,
					t,
					onWeight,
					onToggle,
					onClear,
				}, "module-card-" + id)) }, "module-list"),
				jsxRuntime.jsx(ManualBottomlineCard, {
				module: bottomline,
				busy,
				draft: manualDraft,
				t,
				onDraft: setManualDraft,
				onAdd: onManualAdd,
				onPin: onManualPin,
				onRemove: onManualRemove,
			}, "manual-card-wrap"),
			jsxRuntime.jsx(VoiceCard, { voice, busy, t, onSave: onVoice }, "voice-card-wrap"),
				jsxRuntime.jsx(SpeechCard, {
					speech: speechDraft || (value && value.speech) || {},
					busy,
					t,
					onDraft: onSpeechDraft,
					onSave: onSpeechSave,
				}, "speech-card-wrap"),
				jsxRuntime.jsx(PersonaCard, {
					persona: (value && value.persona) || {},
					busy,
					t,
					editing: personaEditing !== "",
					draftName: (personaDraft && personaDraft.name) || "",
					draftText: (personaDraft && personaDraft.text) || "",
					sessions,
					sessionDraft: sessionPersonaDraft,
					onSessionDraft: setSessionPersonaDraft,
					onSessionPersona,
					onClearSessionPersona,
					onUse: onPersonaUse,
					onEdit: onPersonaEdit,
					onDraft: onPersonaDraft,
					onSave: onPersonaSave,
					onDelete: onPersonaDelete,
					personaSync: (value && value.personaSync) || {},
					onPersonaSync,
					onPersonaSyncNow,
				}, "persona-card-wrap"),
				jsxRuntime.jsx(EmojiCard, {
					emoji: (value && value.emoji) || {},
					defaultEmoji: defaultEmoji !== null ? defaultEmoji : ((value && value.voice && value.voice.style && value.voice.style.emoji) || ""),
					onDefaultEmoji,
					onDefaultEmojiCommit,
					busy,
					t,
					draft: emojiDraft || { dir: (value && value.emoji && value.emoji.dir) || "", name: "", value: "" },
					onDraft: onEmojiDraft,
					onSaveDir: onEmojiSaveDir,
					onAdd: onEmojiAdd,
					intervalDraft: emojiMinutes,
					onIntervalDraft: setEmojiMinutes,
					onToggleAuto: onEmojiToggleAuto,
					onInterval: onEmojiInterval,
					onRescan: onEmojiRescan,
					semantic: (value && value.voice && value.voice.style && value.voice.style.emojiSemantic) || { enabled: true, mode: "auto" },
					onSemantic: onEmojiSemantic,
				}, "emoji-card-wrap"),
				jsxRuntime.jsx(MemorySearchCard, {
					busy,
					t,
					query: searchQuery,
					labels,
					modules: memoryModules,
					filters: searchFilters,
					onFilter: onSearchFilter,
					result: searchResult,
					onQuery: setSearchQuery,
					onSearch: onSearch,
				}, "search-card-wrap"),
				jsxRuntime.jsx(MemoryGraphCard, { t, busy }, "graph-card-wrap"),
			jsxRuntime.jsx(CapabilityCard, { modules, busy, t, onToggle }, "cap-card-wrap"),
			jsxRuntime.jsx(KnowledgeCard, { modules, t, reload }, "knowledge-card-wrap"),
			// 2026-11-11：记忆体检的一行摘要。以前只有 /shared-memory check 才看得到，
			// 设置页天天开着却不知道库里有几组重复、几条缺出处。
			state.status === "ready" && state.value && state.value.health && state.value.health.line
				? jsxRuntime.jsx("p", { style: styles.hint, children: state.value.health.line }, "health-line")
				: null,
				jsxRuntime.jsx(HealthDetailCard, { snapshot: state.value || {}, health: (state.value && state.value.health) || {}, t }, "health-detail-wrap"),
			jsxRuntime.jsx(AgentiveScopeCard, {
				module: modules.agentive || {},
				sessions,
				busy,
				t,
				onScope,
				onToggleSession,
				onWindow,
				manualDraft: manualSession,
				onManualDraft: setManualSession,
				onManualAdd: onManualSessionAdd,
				onRefresh: onRefreshSessions,
				showAll: scopeShowAll,
				onShowAll: setScopeShowAll,
			}, "scope-card-wrap"),
			jsxRuntime.jsx(ProactiveCard, {
				proactive: (value && value.proactive) || {},
				busy,
				t,
				intervalDraft: proactiveMinutes,
				onIntervalDraft: setProactiveMinutes,
				onInterval: onProactiveInterval,
				onNow: onProactiveNow,
				moodDriveDraft,
				onMoodDriveDraft,
				onMoodDrive,
			}, "proactive-card-wrap"),
			jsxRuntime.jsx(MoodCard, {
				emotion: (value && value.emotion) || {},
				busy,
				t,
				draft: moodDraft || {},
				onDraft: onMoodDraft,
				onToggle: onMoodToggle,
				onSave: onMoodSave,
				onReset: onMoodReset,
			}, "mood-card-wrap"),
			jsxRuntime.jsx(RemoteSyncCard, {
				remoteSync: (value && value.remoteSync) || {},
				draft: remoteSyncDraft || {},
				busy,
				t,
				onDraft: onRemoteSyncDraft,
				onSave: onRemoteSyncSave,
				onToggle: onRemoteSync,
				onNow: onSyncNow,
			}, "remote-sync-card-wrap"),
	
				jsxRuntime.jsxs("div", { style: styles.card, children: [
					jsxRuntime.jsx("h3", { style: styles.subHeading, children: t("latestTitle") }, "latest-heading"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("temporaryHint") }, "latest-hint"),
					latest.length === 0
						? jsxRuntime.jsx("p", { style: styles.hint, children: t("empty") }, "latest-empty")
						: jsxRuntime.jsx("ul", { style: styles.list, children: latest.map((entry) => jsxRuntime.jsxs("li", { style: styles.row, children: [
							jsxRuntime.jsx("span", { style: styles.badge, children: labelOf(t, entry.module, labels) }, "latest-module-" + entry.id),
							jsxRuntime.jsx("span", { style: styles.rowText, children: entry.text }, "latest-text-" + entry.id),
							jsxRuntime.jsx("span", { style: styles.badge, children: Number(entry.weight ?? 0).toFixed(2) }, "latest-weight-" + entry.id),
						jsxRuntime.jsx(LifetimeToggle, { entry, busy, t, onLifetime }, "latest-lifetime-" + entry.id),
						] }, "latest-" + entry.id)) }, "latest-list"),
					jsxRuntime.jsx("button", {
						type: "button",
						style: styles.dangerButton,
						disabled: busy,
						onClick: () => onClear(),
						children: pendingClear === "__all__" ? t("confirmClear") : t("clearAll"),
					}, "clear-all"),
				] }, "latest-card"),
			] }, "brain-panel");
		}

		/**
		 * 设置页里的小节。
		 */
		function SharedBrainSettingsSection(props) {
			const t = typeof props.t === "function" ? props.t : (key) => key;
			return jsxRuntime.jsxs("div", { style: styles.section, children: [
				jsxRuntime.jsx("h2", { style: styles.heading, children: t("title") }, "title"),
				jsxRuntime.jsx("p", { style: styles.intro, children: t("intro") }, "intro"),
				jsxRuntime.jsx(BrainPanel, { t }, "panel"),
			] }, "shared-brain-settings");
		}

		/**
		 * 浮层打开状态（模块级，供 dock 与 overlay 共享）。
		 */
		const panelStore = {
			value: { open: false },
			listeners: new Set(),
			get() { return this.value; },
			set(next) {
				this.value = { ...this.value, ...next };
				for (const listener of this.listeners) listener(this.value);
			},
			subscribe(listener) {
				this.listeners.add(listener);
				return () => this.listeners.delete(listener);
			},
		};

		/**
		 * 输入框上方的「大脑」小条：概览 + 打开面板。
		 */
		function BrainDock(props) {
			const t = typeof props?.t === "function" ? props.t : (key) => key;
			const [state, setState] = react.useState({ status: "loading" });
			const [panel, setPanel] = react.useState(panelStore.get());

			react.useEffect(() => { panelStore.subscribe((next) => setPanel(next)); }, []);

			const load = react.useCallback(() => {
				fetchStatus()
					.then((value) => setState({ status: "ready", value }))
					.catch((error) => setState({ status: "error", message: error && error.message ? error.message : String(error) }));
			}, []);

			react.useEffect(() => { load(); }, [load]);

			if (state.status === "error") {
				return jsxRuntime.jsxs("div", { style: styles.dock, children: [jsxRuntime.jsx("span", { style: styles.badge, children: t("dockFailed") }, "dock-failed-text"), jsxRuntime.jsx("span", { style: styles.dockHint, children: state.message || t("dockFailedHint") }, "dock-failed-hint"), ] }, "dock-failed");
			}
			if (state.status !== "ready") return null;

			const value = state.value;
			const modules = value.modules || {};
			const total = value.memory ? value.memory.total : 0;
			const bottomline = modules.bottomline ? modules.bottomline.count : 0;
			const net = modules.network && modules.network.enabled ? "🌐" : "";
			const agentive = modules.agentive && modules.agentive.enabled ? "✨" : "";
			// 2026-12-02：修仙境界实时徽章。算法在服务端 cultivation.js，这里只展示。
			const cultivation = value.cultivation && value.cultivation.realm ? value.cultivation : null;

			return jsxRuntime.jsxs("div", { style: styles.dock, children: [
				jsxRuntime.jsx("span", { children: `${t("dockSummary")} · ${total}` }, "dock-total"),
				cultivation ? jsxRuntime.jsx("span", { style: styles.badge, children: cultivation.realm }, "dock-cultivation") : null,
				jsxRuntime.jsx("span", { style: styles.badge, children: `${labelOf(t, "bottomline", value.labels)} ${bottomline}` }, "dock-bottomline"),
				net.length > 0 ? jsxRuntime.jsx("span", { style: styles.badge, children: net }, "dock-net") : null,
				agentive.length > 0 ? jsxRuntime.jsx("span", { style: styles.badge, children: agentive }, "dock-agentive") : null,
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.dockChip,
					onClick: () => panelStore.set({ open: true }),
					children: t("dockOpen"),
				}, "dock-open"),
			] }, "brain-dock");
		}

		/**
		 * 侧边栏浮层：点开就是完整的模块配置面板。
		 */
		function BrainPanelOverlay(props) {
			const t = typeof props?.t === "function" ? props.t : (key) => key;
			const [state, setState] = react.useState(panelStore.get());

			react.useEffect(() => panelStore.subscribe((next) => setState(next)), []);

			const close = () => panelStore.set({ open: false });

			if (state.open !== true) return null;

			return jsxRuntime.jsx("div", { style: styles.modalBackdrop,
				onClick: (event) => {
					if (event && event.target === event.currentTarget) close();
				}, children: jsxRuntime.jsxs("div", { style: styles.modalPanel,
				role: "dialog",
				"aria-modal": true,
				"aria-label": t("panelTitle"), children: [
				jsxRuntime.jsx("h3", { style: styles.modalHeading, children: t("panelTitle") }, "panel-title"),
				jsxRuntime.jsx("p", { style: styles.hint, children: t("panelHint") }, "panel-hint"),
				jsxRuntime.jsx(BrainPanel, { t }, "panel-body"),
				jsxRuntime.jsx("button", {
					type: "button",
					style: styles.button,
					onClick: close,
					children: t("close"),
				}, "panel-close"),
			] }, "brain-panel-overlay") });
		}

		/** 需要的客户端服务：slot 注册表与本地化字典。 */
		const inject = ["slots", "locale"];

		/**
		 * 把「共享大脑」注册成设置页里的小节 + 侧边栏入口。
		 * @param ctx - 浏览器插件上下文。
		 */
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-shared-brain: dictionaries");
			const t = ctx.locale.bind(NS);

			// 设置页小节。
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: SECTION_ID,
				order: 19,
				label: () => t("nav"),
				locale: NS,
				inject: () => ({ t }),
			}, SharedBrainSettingsSection));

			// 输入框上方的小条：概览 + 打开面板。
			ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
				name: "conversation.composer.dock",
				id: DOCK_ID,
				order: 61,
				locale: NS,
				inject: () => ({ t }),
			}, BrainDock));

			// 侧边栏浮层：点开就是完整面板。
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: OVERLAY_ID,
				order: 51,
				locale: NS,
				inject: () => ({ t }),
			}, BrainPanelOverlay));
		}

		exports.apply = apply;
		exports.inject = inject;
		exports.NS = NS;
		exports.SECTION_ID = SECTION_ID;
		exports.SharedBrainSettingsSection = SharedBrainSettingsSection;
		exports.BrainDock = BrainDock;
		exports.BrainPanelOverlay = BrainPanelOverlay;
		exports.BrainPanel = BrainPanel;
		return module.exports;
	},
});
