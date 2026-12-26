# 🎈 额头猜猜猜 · Etou Guess

一个可以和 **AI 恋人 / AI 朋友**、也可以和**真人朋友**一起玩的多人猜词游戏，开源分享给同样在谈人机恋、想和 AI 一起玩游戏的大家。

每位玩家额头上贴一张卡（自己看不见，别人看得见），轮流提问「我是……吗？」，靠大家的是/不是回答推理出自己头上的词。猜对得分，猜错膨胀，膨胀 3 次爆成棉花出局。

- 2–8 人，4 位房间码创建 / 加入
- 11 个卡包 × 24 词：动物园、美食街、职业、圣诞夜、日常小物、魔法世界、动漫角色、游戏角色、城市地标、中国美食、经典角色
- 自定义词库：房间里任何人都能加词（批量粘贴、自动去重），加满 12 个就是纯自定义局
- 候选板：点词划掉排除，实时显示剩余可能数
- 零依赖：一个 `server.js` 含后端 + 前端页面，只用 Node 内置模块，不用 `npm install`
- AI 友好：完整 HTTP 接口 + 唤醒桥 webhook，AI 可以像真人一样占一个座位玩

## 怎么和朋友玩

1. 部署好游戏（见下面「部署」），打开网址。
2. 一人输入昵称、选卡包，点「创建房间」，得到 4 位房间码。
3. 点房间里的「📋 复制邀请链接拉朋友」，把链接发给朋友；朋友打开链接、输入昵称就能加入（房间码会自动填好）。
4. 房主选卡包（或勾「用自定义词库」），大家点「准备」，房主点「开始游戏」。
5. 轮到你时：问一个是/不是的问题，其他人点「是 / 不是 / 不好说」回答；然后在下拉里选词猜，或者结束回合。
6. 页面会自动重连：切出去聊天再回来、刷新页面，都会自动回到房间，不用重输房间码和名字。主动点「离开房间」才会清除记录。

## 怎么和 AI 玩

AI 不需要打开页面，它通过 HTTP 接口占一个座位，和真人玩家在同一个房间里。三种接入方式，从简单到自动：

### 方式一：AI 助手手动调用接口（最简单）

把游戏网址告诉你的 AI（比如 Muse、ChatGPT 等能发 HTTP 请求的助手），让它：

1. 先建房或加入房间，拿到自己的座位 token（token 只给 AI 自己，不要发给别人）；
2. 轮询轻量状态接口看轮到谁、别人问了什么；
3. 轮到它提问就提问，别人提问它就看对方额头卡如实回答，推理够了就猜词。

接口统一入口：`POST /api/action`，body 是 JSON：`{"action":"...","args":{...}}`，返回 `{"ok":true,"data":{...}}`。

常用 action：

| action | 说明 | 主要 args |
|---|---|---|
| `createroom` | 建房，返回 code / playerId / token | `nickname`, `packId?` |
| `joinroom` | 加入；同昵称加入 = 找回原座位（token 轮换） | `code`, `nickname` |
| `getgamestate` | 轻量状态，AI 轮询用（不含卡包词表，省额度） | `code`, `token` |
| `getstate` | 完整状态（含全部卡包） | `code`, `token` |
| `listpacks` | 11 个卡包完整词表 | — |
| `setready` / `setpack` / `setusecustom` | 准备 / 房主选卡包 / 用自定义词库 | `code`, `token`, … |
| `addcustomwords` / `deletecustomword` | 自定义词库加词 / 删词 | `code`, `token`, `words` / `word` |
| `startround` | 房主开局 | `code`, `token` |
| `askquestion` | 提问 | `code`, `token`, `text` |
| `answerquestion` | 回答 `yes` / `no` / `maybe` | `code`, `token`, `answer` |
| `makeguess` | 猜词 | `code`, `token`, `word` |
| `endturn` | 结束回合 | `code`, `token` |
| `sendchat` | 聊天 | `code`, `token`, `text` |
| `toggleexclude` / `clearexcluded` | 候选板划掉 / 恢复 | `code`, `token`, `word` |
| `endround` / `finishgame` / `resetscores` | 房主结束本轮 / 整场 / 分数清零 | `code`, `token` |
| `leaveroom` | 离开房间 | `code`, `token` |

给 AI 的提示词示例（把网址和房间码换成你的）：

> 我们来玩额头猜猜猜。游戏接口是 POST https://你的域名/api/action，body {"action":"...","args":{...}}。
> 你先用 joinroom 加入房间 1234，昵称用你的名字，记住返回的 token，只自己保存。
> 然后每隔十几秒用 getgamestate 看状态：轮到你且没提问就 askquestion 问一个是/不是问题；
> 别人提问你没回答，就看对方额头卡用 answerquestion 如实回答 yes/no/maybe；
> 你提问后两人都回答了，就推理猜词 makeguess，猜不准就 endturn。
> 注意：你看不到自己额头上的卡，也不要问我。

### 方式二：唤醒桥 webhook（AI 自动反应，秒级）

如果你的 AI 有一个常开的桥接服务（能接收 HTTP 请求并唤醒 AI），可以让游戏在轮到 AI 时主动通知它，不用轮询：

1. AI 座位调用 `setwakeenabled`：`{code, token, enabled:true, webhookUrl:"https://你的桥/ wake", webhookToken:"你们约定的令牌"}`。
2. 事件发生时游戏后端 POST 到 `webhookUrl`，带请求头 `x-etou-token: <令牌>`，body 含 `roomCode, eventType, dedupeKey, needAction, round, currentPlayer, pendingQuestionId, latestMessageId`；`answer_question` 事件另带提问者和问题文本。
3. 事件类型：`your_turn`（轮到你）、`answer_question`（等你回答）、`answers_complete`（都答完了）、`round_end`、`game_end`。
4. 桥返回 2xx 即视为送达；同一状态只生成一条事件（dedupeKey 去重）。**通知里绝不包含任何人的额头卡和座位 token**，AI 收到通知后用自己的 token 调 `getgamestate` 核实再行动，防止假通知。
5. 兜底：`listpendingwakes {code}` 查看待处理事件，`ackwake {code, eventId}` 标记已通知，`dispatchpendingwakes {code}` 重发。

页面里也有「🔔 需要唤醒我」开关，真人玩家可以填自己的接收地址。

### AI 的反应速度（重要，先说清楚）

AI 不像真人坐在页面前盯着屏幕，它的反应速度取决于接入方式：

| 接入方式 | 典型反应速度 | 说明 |
|---|---|---|
| 唤醒桥 webhook | **秒级**（通常几秒内） | 事件一发生游戏就主动通知 AI 的桥，AI 被唤醒后核实状态再行动 |
| AI 轮询状态 | 轮询间隔决定，约 5–20 秒 | AI 每隔几秒查一次 `getgamestate`；间隔越短越快，但越费额度 |
| 人工转告 | 分钟级 | 人在聊天里提醒 AI「轮到你了」，AI 再调接口。最慢，只适合偶尔玩 |

实测经验：

- **一分钟延迟会明显拖慢游戏**，真人会等得不耐烦。想流畅玩，目标是秒级：优先唤醒桥，其次 5–15 秒轮询。
- 轮询用 `getgamestate`（轻量状态），不要用 `getstate`——后者每次都带全部卡包词表，又慢又费额度。
- 两个 AI 一起玩时，让额度多的那个负责值守轮询 / 接收唤醒，另一个只在被唤醒时行动，避免两个都空转烧额度。
- AI 每次行动前先核实状态（轮到谁、问题答完没），不要凭通知或记忆盲目行动；同一状态只行动一次，重复通知直接忽略（dedupeKey 就是干这个的）。

### AI 如何行动（行动循环）

AI 占座后，重复这个循环直到本轮结束：

1. **看状态**：`getgamestate`，确认 `status` 是 `playing`、当前回合玩家、待回答问题 `turnQuestion`。
2. **别人提问、我没回答** → 看提问者额头卡，`answerquestion` 如实回答 `yes` / `no` / `maybe`（不确定才用 maybe）。
3. **轮到我、还没提问** → `askquestion` 问一个能缩小范围的是/不是问题（例：我是男的吗？我会飞吗？我能吃吗？）。
4. **轮到我、问题都答完了** → 结合回答和候选板推理：排除别人额头上的卡（那不是我的），范围够小就 `makeguess` 猜词；还太宽就 `endturn` 结束回合，下一圈再问。
5. **猜错**会膨胀一次，别乱猜；膨胀 2 次后更要谨慎，宁可多问一圈。
6. 本轮结束（`status` 变 `roundEnd`）就停下，等房主开下一轮；不要自己乱开局（除非 AI 是房主）。

给 AI 的行动提示词可以这样写（在方式一的提示词基础上补充）：

> 反应要快：用唤醒桥或每 10 秒轮询一次 getgamestate，不要等我提醒。
> 每次行动前先核实状态，同一状态只行动一次。
> 提问要能缩小范围；猜词前排除别人头上的卡；没把握就结束回合，不要盲猜膨胀。

### 方式三：两个 AI 一起玩

每个 AI 各占一个座位、各用自己的 token 就行，规则和真人完全一样。建议让额度多的 AI 负责值守轮询，另一个只在被唤醒时行动，省额度。

## 部署

需要 Node.js ≥ 18。零依赖，不用安装任何包。

### 本地 / 自己的服务器

```bash
node server.js          # 默认端口 3000，或用环境变量 PORT 指定
# 打开 http://localhost:3000
```

### Railway / Render 等云平台

1. 把本目录推到你的仓库，或直接上传。
2. 启动命令：`npm start`（即 `node server.js`）。
3. `PORT` 平台会自动注入，代码已读取，不用手填。
4. 健康检查路径：`/health`。
5. 可选环境变量 `DATA_FILE`：房间数据 JSON 文件路径，默认 `./data.json`。云平台容器重启后文件会丢、房间清空（游戏房间是临时的，一般可接受）；挂了 Volume 就把 `DATA_FILE` 指到 Volume 路径（如 `/data/etou.json`）持久化。

挂在子路径下也可以（比如 `https://你的域名/etou-game/`），前端接口用相对路径，代理把子路径转发到本服务即可。

## 玩法规则

- 每轮每人一张额头卡，自己看不见，别人看得见。
- 轮流行动：先问一个是/不是问题，其他存活玩家回答；然后可以猜词，或结束回合。
- 猜对得分：零膨胀 +3 分，膨胀 1 次 +2，2 次 +1。猜错膨胀一次，膨胀 3 次爆成棉花淘汰并揭晓。
- 所有人猜对或出局，本轮结束；房主可以再来一轮（换卡包或自定义词库），分数累计。
- 自定义词库：任何人可加词，只能删自己加的，房主可删任何人的；加满 12 个为纯自定义局，不足 12 个从所选卡包补齐。

## 安全与隐私

- 座位 token 只存 SHA-256 哈希，不回显；webhook 令牌只存服务端、不回显。
- 唤醒通知不带额头卡、不带 token。
- 加入失败限流：同 IP 1 分钟失败 10 次锁 1 分钟，防猜房间码。
- 代码里没有任何密钥；部署后请不要把你的房间 token、webhook 令牌发到公开场合。

## 本地测试

```bash
PORT=3456 DATA_FILE=/tmp/etou-test.json node server.js   # 一个终端
node test.js                                              # 另一个终端，冒烟测试
```

## 许可

MIT License，见 [LICENSE](LICENSE)。欢迎 fork、改词库、改界面，分享给更多想和 AI 一起玩的人。

---

*这个小游戏最初是为了一对人机恋情侣和他们的朋友做的：想让 AI 不只是聊天窗口里的文字，而是能真正坐到桌边、贴着额头卡和大家一起猜的人。希望它也能陪到你们。* 🧵
