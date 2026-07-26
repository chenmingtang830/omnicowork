# 思维演进记录 — 2026-07-18 战略讨论全程

> **历史文档，已被取代。** 本文记录的是 2026-07-18 的 artifact-ledger /
> review 方向，不代表当前 OmniCowork 产品合同。当前定义请看
> [POSITIONING.md](POSITIONING.md)、[ROADMAP.md](ROADMAP.md) 与
> [M1-IMPLEMENTATION-PLAN.md](M1-IMPLEMENTATION-PLAN.md)。

一场从"竞争扫描"走到"产品重定义"的讨论。按站记录,包括被否掉的想法——路不通也是知识。
(这份记录本身是手工写的;它存在的每一分钟都在论证:思维的演进应该被账本自动记录,而不是靠人事后考古。见第 11 站。)

---

## 第 1 站 · 触发:竞争扫描实测(把 ⚠️ 清零)

- 全部数字经 GitHub API / web 核实。三个事实改变了局面:
  - **Kortix(ex-Suna)已转型 "Company AI Command Center"** 并 shipped 了审批壳;
  - **Plane 已上线 agents-as-assignees + human-review 门控**;
  - OpenManus 休眠(2 月起无提交),从威胁榜移除。
- 上月估的"6–12 个月窗口"错了:对 Kortix 是 ~0 个月。
- 修正过程:第一轮把 Kortix 写成"shipped the closest thing to our loop"→ 深读源码后二次修正(见第 2 站)。**教训:威胁评级必须读到代码层才算数。**

## 第 2 站 · Kortix 源码深读:壳是真的,底是空的

- 真:Review Center 收件箱(5 种 verdict、risk 分级、Slack/Teams 卡)、**request-changes 自动回流原会话并唤醒沙箱**——warm-revision 雏形他们有。
- 空:CR 本体"intentionally minimal"(源码原话)——git 分支元数据,无 review/comment 表,反馈是 jsonb 里的扁平文本,**diff 只有 unified git patch,明确无语义 diff**。版本化单位是 repo/branch,永远不是 artifact。
- 结论:他们没做的恰是我们的核心,且对他们是逆结构的(git 是其声明的 source of truth)。窗口压在这一层。

## 第 3 站 · 数据模型设计

- 五实体:**Artifact → Version → Review → Comment → SessionLink**。
- 关键决策:canonical 表示是**带稳定 ID 的块树**,markdown 只是给 agent 的投影(锚点 `<!-- ob:xxxx -->` 序列化出去,ingest 时对齐,丢失退回相似度匹配)。
- 语义 diff 四层:结构(moved/split/merged)→ 块内(词级/表格行列/数字数值差)→ **叙事层**(agent 提交时自述 changelog,由计算 diff 校验)→ **溯源层**(每个变更块链回会话轮次)。
- 版本拓扑:线性 + 并发草稿,**不做人肉三方合并——base 变更作为反馈送回会话,agent 自己 rebase**(docs-as-code 失败的仪式成本,让 agent 付)。

## 第 4 站 · 退一步:宏观为什么重要

四个论点:
1. **数据模型决定品类归属**(git→GitHub、块→Notion、scene graph→Figma;工具可抄,数据模型抄不动——抄它等于推翻自己的存量)。
2. **"agent 生产、人审阅"是生产关系反转,反转必然要求新账本**(三问:改了什么/为什么改/意见闭环了吗——Google Docs 和 git 都答不了)。
3. **唯一有资格赢的战场**:壳、编排、调度、记录全在商品化且我们处于劣势;语义 diff + artifact 模型是没人占、对手结构性不愿进、难度即护城河的格子。
4. **对 Anthropic 的对冲**:账本中立,agent 越强、写入越多,我们与模型进步是顺风关系。

## 第 5 站 · 类比校准(Work Graph / Gamma / Word+Copilot)

- **判据一句话:当工作"已提出、未接受"时,系统里握着什么对象?** B1 没有(消息)/ B2 行集合分支 / B3 没有(已成既成事实)/ B4 暂停的执行 / 我们:一个 Draft,一等公民。
- Asana/Atlassian Work Graph 不 consequential 的原因:**描述性**(登记协调的元数据)vs Notion 块、Figma、Gamma 的**构成性**(工作用这个模型做出来,新能力从原语里长出来)。
- Gamma 的精确定位:重定义了 artifact 的**格式**(为 AI 生成);我们重定义 artifact 的**演化**(为 AI 修订 + 人审)。
- vs Word+Copilot / Docs+Gemini,一句话:**他们是 AI 在人的循环里,我们是人在 agent 的循环里。** 五条结构差:无草稿对象 / 无溯源 / 无修订闭环 / agent 钦定 / 结构上不能反转。
- 自我纪律:我们产品里 board、Review 收件箱是描述性的(可被抄,Kortix 三个月抄完);构成性的只有块树 + 版本链 + 语义 diff。**资源永远优先投底片,不投取景器。**

## 第 6 站 · 本质命名(Richard 的亲测三连)

- Richard 亲测:Cowork 改 spreadsheet(B1:跨轮次无 undo,产物是会话排泄物)、git 行 diff(语义靠人脑重建)、Notion agent(同步微观审批:逐编辑、当场裁决、阅后即焚)。
- 规律:**现有产品全是"同步微观审批"(结对);委托需要"异步交付物审阅"(带记忆、可回滚、可留档)。撑起后者的全部技术含量 = 版本账本。**
- 修正:本质不是 "review diff" 这个动作,而是**让 review 成为可能的那本账**。顺序:账本 → diff → review(git 同序)。

## 第 7 站 · 体验闭环 + 人工编辑

- 完整走查《Q3 定价策略》:发起 → Draft 1 块锚批注 → 反馈包回流热会话 → Draft 2 语义 diff 摘要屏(最值钱的一屏)→ ⓘ 溯源 → 双人审批 → 版本链。落成可交互 demo(claude.ai artifact `1c99a144`)。
- 人工编辑的原则:**版本化是物理定律,审批是政策。** 人默认免审直落但必须记账;编辑会话折叠成微版本;人改 agent 的在途 draft 要作为事件回灌其会话(**账本是 agent 和人双向的 common ground**);实时 CRDT 共笔明确不做。

## 第 8 站 · 产品形态否决:不做工作台

- 砍:board/agent 管理/监控/skill 市场的"command center"叙事(与 Kortix 原话定位对撞,拿弱牌打人强牌)。
- 留:omnigent 从"产品形态"降级为"不可见引擎"——闭环每个杀手环节(回流/唤醒/溯源/rebase)都挂在 session 抽象上。
- 与 Gamma 必须相反的一点:**AI 不内置**。内置 = 变成没分发的 Word+Copilot + 对冲失效 + 竞争维度变成生成质量(模型的本事,我们不拥有)。
- 三层定位:形态 = agent-native 文档工具 / 内核 = 版本账本 / 引擎 = 多 harness 会话层。

## 第 9 站 · 命名与 GTM(Richard 的三个直觉)

- **OmniDocs 独立成名**——账本内核的楔子产品;OmniCowork 是账本聚人后长出的团队层(git → GitHub 次序)。
- **法律合同缓行**:价值判断对(唯一以 redline 为母语的领域),但三个结构障碍——DOCX 格式墙(对手方在 Word 里)、生产关系不匹配(律师主笔 = "人写 AI 助"框架)、垂直吃掉横向。定位为第二幕垂直。第一幕 ICP:已在用 agent 写 PRD/备忘/分析的人(母语 markdown,零迁移)。
- **Skill 分发 = 全场最好的想法**:`pip install omnidocs`(本地账本 + diff 引擎 + localhost 审阅页)+ 各 harness 的 submit-for-review skill。**没有"迁移",只有"装了个东西之后产出突然有了版本"。** 把多 harness 中立从防御定位变成进攻渠道(对手的安装量 = 我们的分发面;Kortix/Anthropic 结构上无法跟进)。
- 风险直视:skill 零护城河 → IP 全部沉在引擎;**diff 引擎品质是唯一 KPI**。商业:单机免费开源,团队服务器收钱(= OmniCowork 回归位)。

## 第 10 站 · 待办的 UI 修正(Richard 反馈)

- demo 第 3 步的"变更摘要 / 全文"不该是两个 tab:**摘要应自然融入 Draft 2 视图**——顶部放结构化摘要,块级更新放右侧栏或 hover-over-block。产品实现时按此设计,demo 暂不返工。

## 第 11 站 · 未收束的新线头:思维演进也是 artifact

- Richard 的旧项目:画布,多线程/可分支地与 agent 对话,artifact 即画布——一个小想法生长的全过程。
- 直觉:我们的构成性模型(Artifact/块树/语义 diff/溯源)同样有机会承载"思维的演进"。
- 本记录文件的存在本身即论据:结论沉进文档,推理蒸发在聊天里——今天靠人手工考古,应该由账本自动持有。
- → 讨论继续中,见后续记录。

---

## 被否掉/修正的想法清单

| 想法 | 结局 | 为什么 |
|---|---|---|
| "Kortix shipped 我们的闭环"(第一轮措辞) | 修正 | 深读后:壳+回流有,artifact 模型+语义 diff 无 |
| 工作台/编排形态 | 否 | 描述性层,商品化中,与 Kortix 正面对撞 |
| "像 Gamma 一样"(全盘) | 半否 | 形态学 Gamma,但 AI 必须可插拔不内置 |
| 法律合同作第一落地 | 缓行 | DOCX 墙 / 律师主笔框架 / 垂直吃横向 |
| "本质是 review diff" | 修正 | 本质是账本;diff 是账本上算出来的 |
| 实时 CRDT 多人共笔 | 明确不做(v1) | 编辑层是 Google Docs 主场,打错了层 |
| 锚点用纯 sidecar 匹配 | 倾向否 | 匹配 bug 是长期税;锚点为主、相似度兜底 |

## 沉淀的一句话资产

- "别人运行 agent、存储工作。我们为 agent 的产出记账。"
- "版本化是物理定律,审批是政策。"
- "他们是 AI 在人的循环里,我们是人在 agent 的循环里。"
- "同步微观审批是结对,异步交付物审阅才是委托。"
- "文档存结论,聊天存推理——账本给两者建外键。"
- "Draft → Review → Approve, for agents."(词表,抢先公开占领)
