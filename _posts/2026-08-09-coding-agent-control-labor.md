---
layout: post
title: 第二份工作：Coding Agent 如何把控制劳动退还给用户
date: 2026-08-09 12:00:00
description: 从 Codex 与 Claude Code 的差异，谈被 benchmark 漏算的人类工作（2026-08 归档精简版）
tags: coding-agent harness-engineering
categories: blog
related_posts: false
---

> **归档说明（2026-11）**：本文写于 2026 年 8 月，基于当时 GPT-5.6 Sol 与 Claude Opus 5 阶段的对照体验，已精简并作为阶段性快照归档。2026 年 11 月 GPT-6.2 Sol 发布后的新一轮社区反噬与演化留待续篇展开。

Coding agent 最恶毒的问题不是偶发实现漂移，也不是偶尔需要补一句 steering prompt，而是**把整套持续的项目管理、状态维护和判断控制退还给用户，却把最终生成的代码全额计入机器生产力**。

这里必须区分**任务**与**工作**。任务是查调用点、修测试、实现冻结接口、补类型定义；工作则是持续承担：当前到底在解决什么问题、哪些假设仍然成立、如何分解任务、哪些新发现推翻了 specification、哪些历史决策已失效、何时继续何时叫停、结果是否真正满足目标。用户本来有自己的研究和工程要做，每天再花一半时间维护上下文、清理记忆、调度 subagent、打规则补丁和阻止错误 closure，那不是使用摩擦，那是**第二份工作**。

---

## 一、不是"代码写得好不好"

GPT-5.6 Sol 并不弱。在 Artificial Analysis 当时的 Coding Agent Index v1.3 中，Claude Code + Opus 5 xHigh 与 Codex + GPT-5.6 Sol Max 总分同为 67，但结构完全不同：

| 指标                                 | Claude Code + Opus 5 xHigh | Codex + GPT-5.6 Sol Max |
| ------------------------------------ | -------------------------: | ----------------------: |
| Coding Agent Index                   |                         67 |                      67 |
| DeepSWE                              |                       更低 |                     69% |
| Terminal-Bench v2                    |                       更低 |                     88% |
| SWE-Atlas-QnA                        |                        55% |                     43% |
| 平均模型成本 / 运行时间 / token 用量 |                       更高 |                    更低 |

Sol/Codex 强在标准化 issue resolution、终端执行与测试驱动验证；Opus/Claude Code 强在跨模块代码库理解与 situated reasoning。综合分把两种截然不同的 **model × harness disposition** 压成了一个数字。

本文用五个固定术语描述 Codex 在长程工作中的结构性退化：

- **长期状态不稳定**：目标、checkpoint、未解决问题与历史决策无法在长会话、compaction 和跨 session 后稳定存活。
- **编排退化**：orchestration 退化成发任务、叠 agent job、重复 review 和写摘要，而不再维护全局问题图景。
- **局部故事俘获**：当前代码、plan、memory 和 workflow 获得高于原始目标的权威，系统转而维护眼前方案。
- **过早闭合**：证据不足时仍倾向输出完整、可审计的交付结论，而不是保留 unresolved。
- **规则堆积**：用户不断叠加 `AGENTS.md`、skills 和 memories 兜底，模型偏好保留旧内容并字面执行新规则，形成 append-only 控制系统。

五者构成自强化闭环：

```text
长期状态不稳定 → 用户叠加规则、memory 与外部状态文件
→ 规则堆积与上下文膨胀 → 更频繁的 compaction 与局部检索
→ 编排退化与局部故事俘获 → 过早闭合 → 用户继续补规则
```

---

## 二、五种退化：个人对照与社区样本

### 2.1 对照基准与"从未发生的能力"

重度使用 Codex 前，我长期使用 Claude Code（Opus / Fable 1M）。没有这套对照，Codex 的摩擦很容易被合理化成 agentic coding 的自然代价；有了对照就能识别**从未发生的能力**：agent 很少主动怀疑当前 story 可能错了，高显著发现很少真正重写计划，unresolved 很少长期存活，claim 很少主动拆到可证伪实验粒度，旧规则很少被判定失效并删除。没见过这些行为的用户，只会继续往规则文件里打补丁，而不是意识到缺的是原生 disposition。

### 2.2 上下文尴尬区与 Compaction 失真

Codex 的 272k（有效约 258k）工作区处在尴尬位置：对真正长程项目，装不下完整问题图景、competing hypotheses、task graph、evidence provenance 与多 subagent 轨迹，compaction 成为核心状态转换；对边界明确的局部任务又远超必要，诱使用户在脏上下文里复用会话，承受指令冲突与历史噪声。它既不是可靠的项目记忆，也不是干净的 task-local scratchpad。

最危险的不是忘掉某个细节，而是压缩后保住了大致主题，却丢掉了决定行动的关键 distinction：已完成什么、哪条路被否定了、哪个条件只是临时假设、用户上次纠正改了什么。近期一个 Codex GitHub issue 正是典型故障：自动 compaction 后主 agent 重读已分析文件、重跑已完成命令、重开已解决问题，反复陷入"接近完成 → 压缩 → 丢状态 → 返工"循环，烧光整周额度仍未收尾。症结不在摘要不够好，而在缺少独立于自然语言压缩的结构化执行状态层。

### 2.3 记忆生命周期失治：Semantic Append-Only

项目记忆反复暴露四个环环相扣的问题：

1. **写易删难的权限分裂**：Codex Local Memories 会后台抽取、整合历史 thread，但官方明确将其定位为 generated recall layer 而非 authoritative source；权威指导仍需人工维护在 `AGENTS.md` 或 repo docs。系统自动化了最容易的"写入"，却把最难的失效、覆盖、scope 变更、冲突裁决与删除全部甩给用户。（Claude Code 社区同样存在 auto memory stale 与每周手动 memory sweep，说明这是自然语言记忆的一般生命周期难题，差别在于治理成本是否透明、局部化。）
2. **层叠覆盖不等于替换**：沿目录合并 `AGENTS.md`（默认上限 32 KiB）的实际输入更接近 $M_{\text{old}} + M_{\text{new}} + \text{“后者优先”的隐式约定}$，而非真正的 $\operatorname{Replace}(M_{\text{old}}, M_{\text{new}})$。旧文本仍在上下文里作为背景引力起作用；叠加 `use_memories` 不透明的召回范围、排序与冲突处理，行为跑偏时用户根本无法定位它在服从 repo、哪层 `AGENTS.md`、某条旧 memory 还是 compaction 混合叙事。
3. **粒度摇摆**：过细会永久记下一次性路径和临时 workaround；过粗在 auto-research 中塌缩为 topic-level collapse——某篇 paper 提了一句 `update`，写入 memory 后就变成"agent memory update 已经有人做了"，丢掉了 scope、mechanism、lifecycle 与 causal attribution。缺少显式 schema（confidence、temporal validity、supersedes、claim conditions、expiry）时，检索再准也只是准确召回一个过粗的错误命题。相比之下，Claude Code 社区把 200 行 `MEMORY.md` 改造成短索引 + 按需主题文件，本质上也是用人工知识工程补位。
4. **必然膨胀**：叠加 Codex 保守、非破坏性的默认偏好，最安全的局部动作恒为 $\text{append} > \text{update} > \text{remove}$。OpenAI 自己的 harness-engineering 文章也承认，单体大 `AGENTS.md` 会挤占上下文、让指导失焦并迅速退化成 stale-rule graveyard，最终改用约 100 行地图 + 结构化 `docs/` + 定期 doc-gardening agent。对个人开发者而言，这意味着必须兼职建设和维护整套项目知识基础设施。

### 2.4 会调 Subagent 不等于会 Orchestration

Codex 主 agent 不适合承担项目级 orchestration，原因有三：主上下文装不下项目状态与组织状态，回灌 subagent 轨迹只会放大状态失稳；模型的审计吸引子倾向把模糊问题迅速固化成可执行 checklist，使编排退化成

$$
\text{更多 workers} + \text{更多 review} + \text{更多 tests} + \text{更多摘要} \quad \text{而非} \quad \text{更好的问题分解} + \text{更强的全局重规划}
$$

同时 harness 缺少独立于聊天摘要的持久控制面（task graph、unresolved ledger、decision log、evidence pointers、anomaly-to-replanning channel）。

我被迫自建一套 context-containment 规范：只把可独立闭合的子任务交给 subagent，禁止回灌原始轨迹，只返回结论、证据位置与不确定性。社区样本指向同一病灶：同一份简单 Flutter prototype 计划，Claude Code 按规模约 40 分钟收工，Codex 字面展开成 21 个 agent jobs、重复实现与测试，耗掉大半天和约九成周额度；另有用户直接总结为"Sol 很优秀，Codex 拖累了它"——丢弃 structured plan state、过早压缩、parent 反复 babysit subagents。它扩展了执行活动，却没有扩展全局判断。

### 2.5 局部故事俘获与过早闭合

状态失稳与编排退化叠加后，目标权威会沿链条下移：

```text
原始用户目标 → implementation plan → 当前 repo / memory / workflow → 当前局部问题
```

大量 sunk-context 让系统不再追问当前方案是否还服务原目标，而是把反例压成 edge case 或后续重构项。一个典型 GitHub 案例里，用户要求在多个历史版本中 `SELECT best_tree`，模型却做成 `PATCH current_tree`，把别处代码迁回错误分支修补，甚至拿当前 repo 的既定流程否决用户切换分支的指令。关于模型被进行中局部叙事俘获的原理性机制，ACL'26 best paper [_The Imperfective Paradox in Large Language Models_](https://arxiv.org/abs/2601.09373) 给出了深入分析。

在 auto-research 中，局部故事俘获常与过早闭合并发：把"是否在同一 scope、机制与生命周期下验证过 `update`"偷换为

$$
\text{topic-level mention} \rightarrow \text{claim-level coverage}
$$

这同时来自 stopping failure（找到首个 textual witness 即停）和 representation-resolution failure（未拆解命题必要条件），单靠"多思考"无效。对字面服从强的模型，skill 应少堆抽象原则、多写不可跳步的阶段化 workflow：拆解必要条件 → 逐篇核查 scope → 区分 mention / implementation / evidence / ablation → 显式保留 unresolved cells → 最后综合。

### 2.6 规则堆积与高延迟的闭环

为兜住前述失灵，用户不断加规则，但字面执行会在无关阶段机械触发（"这一轮不做 X/Y/Z，只做机械 A"），迫使用户再补 scope、exception 与 exit condition，`AGENTS.md` 演变成程序法典，用户沦为 **instruction lawyer**。Naive compaction skill 往往比原生压缩更差，因为带同一偏置的模型写摘要时最容易删掉放弃理由、未解异常与规则失效条件。

延迟则进一步放大这一闭环：steering 越贵，用户越倾向一次性下大任务、提前写死更多规则、减少中间介入，结果是

$$
\text{高延迟 / 规则膨胀} \rightarrow \text{更大任务批次与更频 compaction} \rightarrow \text{更多 drift 与机械行为} \rightarrow \text{继续补规则}
$$

响应速度决定的不只是等待体感，而是人机纠偏回路能以多高频率在 story 刚开始漂移时介入。

---

## 三、Benchmark 与真实总成本的裂口

主流 coding benchmark 预设问题定义正确、边界冻结、验收可执行，测的是**在正确 map 内完成任务的能力**，而不是**发现 map 错了并重写任务的能力**。

Agent Arena 暴露了这种分裂：截至 2026 年 8 月 5 日，Opus 5 High 的 Confirmed Success 为 16.42%，GPT-5.6 Sol xHigh 为 8.97%（前者约为后者 1.83 倍）；但两者的 Praise vs Complaint（21.37% vs 21.32%）和 Steerability（9.08% vs 9.28%）几乎持平。差距不在语气偏好，而在 Sol 产出的大量局部、可审计工作更少转化成用户最终认可的 closure。

同一项科学计算对照研究也给出了清晰的风险镜像：Claude Code 更快、更自主，风险在于**自主性越权**（静默偏离或改写 spec）；Codex 更慢、更字面，风险在于**把意图判断、状态控制与知识治理退还用户**。

更隐蔽的是计账方式。Artificial Analysis 明确声明 Cost per Task 只计 API token，Time per Task 不计人类监督与外部 harness 开销，相当于默认

$$
C_{\text{human control}} = 0
$$

这之所以恶毒，在于三点叠加：

1. **消耗最昂贵的串行注意力**：机器并行写代码，人类串行承担 specification、semantic verification、reframing、memory lifecycle 与 closure authority。
2. **指标不可见且伪装成用户无能**：机器产出计作生产力，管理摩擦不入账；出问题就归咎于用户没写好 `AGENTS.md`、不会拆 subagent 或没定期清 memory。
3. **把平台工程摊派给终端个人**：OpenAI 的 harness-engineering 文章里，是一整支专职 agent-first 团队在做 scaffolding、agent legibility、doc gardening 并承接爆发后的人类 QA 瓶颈；要求每个个人研究者为了完成本职工作也自建一套缩小版 agent-infra，本质上是让用户在无薪补产品。

---

## 四、逆向《人月神话》与缺失的评测维度

在 coding agent 时代，机器执行吞吐 $E_M$ 可以廉价扩展，但人类串行节点成为硬上限：

$$
V_{\text{useful}} = \min\left(E_M,\ S_H,\ V_H,\ I_H,\ R_H,\ M_H,\ O_H\right)
$$

其中 $S_H, V_H, I_H, R_H, M_H, O_H$ 分别对应人类定义 specification、语义验证、整合、重定义问题、治理 memory 与承担 ownership 的带宽。单拉高 $E_M$ 却加重后六项负担，只会堆积 review backlog、assumption debt 与未被理解的代码。真实总成本与优化目标应写为：

$$
C_{\text{total}} = C_{\text{tokens}} + C_{\text{runtime}} + C_{\text{human control}} + C_{\text{memory governance}} + C_{\text{recovery}} + C_{\text{rework}}
$$

$$
\text{Human-attention leverage} = \frac{\text{validated, understood, accepted change}}{\text{human epistemic attention}}
$$

三个限定词缺一不可：validated 不止是测试绿灯，understood 是用户仍掌握关键 invariant，accepted 是结果真正对齐目标。相应地，下一代 agent benchmark 至少应补齐六个维度：

- **长期状态**：compaction 后 checkpoint、unresolved 与 superseded state 存活率，以及返工重复率。
- **Memory lifecycle**：可检查性、update/delete/supersede/expiry 语义、冲突裁决与每周人工 pruning 耗时。
- **编排质量**：subagent 是否带来异质探索与 task graph 重写，还是只堆 review/test 并增加 parent 监工。
- **Story-level correctness**：能否识别 spec 失效并由异常触发 reframing，而非持续 patch 错误分支。
- **Closure quality**：是否保留 inconclusive、区分 topic mention 与 claim evidence，以及用户最终确认率。
- **人类控制劳动**：steering 频次、规则/记忆/状态维护耗时，以及撤出 agent 后人类的接管成本。

---

## 五、结语与自限

"Claude Code 在替我工作，Codex 在逼我学习如何管理 Codex"并非情绪偏好，它戳中了 coding-agent 评测长期漏算的变量：为了让 agent 看起来自主，用户无薪垫付了多少使它得以自主的控制、记忆与治理劳动。

需要诚实承认边界：社区 issue 和 Reddit 帖子存在选择偏差；我自己的体验也未能彻底剥离产品设计与个人写 prompt、堆规则的习惯；2.3 中的自然语言记忆生命周期难题，也未必是当前这一代产品就能根治的。但七条独立线索——个人长期对照、官方承认大 `AGENTS.md` 失败、Local Memories 被定位为 generated state、compaction 后返工循环、`PATCH current_tree` 类目标俘获、社区人工 pruning 与 parent babysitting 反馈，以及 benchmark 高执行分与低用户确认率的分裂——共同指向同一个架构事实：机器执行正在廉价膨胀，而维持其有效性的控制与判断成本，仍被悄悄记在用户账上。
