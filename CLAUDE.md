# CLAUDE.md

本文件为 Claude Code（claude.ai/code）在此仓库中的操作提供指引。

## 项目概述

🍅 番茄钟 — 极简桌面番茄钟应用。纯 HTML/CSS/JS，通过本地 Node.js HTTP 服务器提供服务并自动打开浏览器。计时状态使用 `localStorage`（无后端）。无构建步骤、无框架、无依赖。

## 常用命令

```bash
# 启动应用
node server.js          # 监听 http://localhost:3099，自动打开浏览器
```

## 架构说明

零依赖，共四个文件：

| 文件 | 职责 |
|------|------|
| `server.js` | Node.js HTTP 服务器 — 从 `public/` 提供静态文件，自动打开浏览器 |
| `public/index.html` | 单页 UI：模式切换、SVG 环形进度条、计时显示、控制按钮、今日统计 |
| `public/styles.css` | 番茄红主题，通过 CSS 类切换模式（`<body>` 加 `.break-mode`） |
| `public/app.js` | 全部应用逻辑 — 状态机、计时、localStorage、通知、键盘快捷键 |

### 状态机（app.js）

```
IDLE → (开始) → RUNNING → (完成) → IDLE（自动切换模式）
RUNNING → (暂停) → PAUSED → (继续) → RUNNING
```

- `state.mode`：`'work'` | `'break'`
- `state.phase`：`'idle'` | `'running'` | `'paused'`
- `state.currentRound`：追踪 1-4 轮，用于长休息调度

### 计时常量（硬编码）

- 工作时间：25 分钟
- 短休息：5 分钟
- 长休息：15 分钟（每第 4 轮）
- 长休息间隔：4 轮

### 数据流

1. `setInterval`（1 秒间隔）递减 `remainingSeconds` 并更新 SVG 圆环偏移量
2. 归零 → `onTimerComplete()` 触发桌面通知、更新轮次、保存到 `localStorage`
3. 统计数据以 `{ date, completedPomodoros }` 格式保存在 `localStorage` 的 `pomodoroStats` 键中，每天自动重置

### 设计 Token

| 角色 | 色值 |
|------|------|
| 工作模式主色 | `#e74c3c`（番茄红） |
| 休息模式主色 | `#27ae60`（绿色） |
| 背景色 | `#f5f5f5` |
| 文字色 | `#2c3e50` |
| 按钮背景 | `#ecf0f1` |

## 关键行为

- **自动切换**：计时完成 → 自动在工作/休息间切换，无需手动确认
- **关闭即退出**：无托盘/后台行为
- **通知**：仅使用 `Notification` API（无声），首次加载时请求权限
- **快捷键**：`Space` = 开始/暂停，`R` = 重置
- **窗口**：400×520px 固定大小（浏览器中为页面尺寸）
- **无设置页**：所有计时值在 `app.js` 顶部以常量硬编码
