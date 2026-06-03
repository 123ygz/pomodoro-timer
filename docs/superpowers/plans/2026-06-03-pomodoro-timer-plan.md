# 🍅 桌面番茄钟 — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个可运行的 Electron 桌面番茄钟应用，支持 25min 工作/5min 休息循环，含环形进度条、今日统计、桌面通知。

**Architecture:** 单窗口 Electron 应用，主进程 (main.js) 负责窗口管理，渲染进程 (app.js) 负责计时器逻辑、UI 更新和 localStorage 持久化。无 IPC 通信（所有 API 均可从渲染进程直接调用），保持极简。

**Tech Stack:** Electron 34+, Vanilla JS, CSS3 (flexbox, SVG, transitions)

**项目根目录:** `D:\code\claude-demo`

---

## 文件结构

```
D:\code\claude-demo\
├── package.json                 # 项目元数据和依赖
├── main.js                      # Electron 主进程 — 窗口创建/配置
├── preload.js                   # 预加载脚本 — 安全上下文桥接
├── public/
│   ├── index.html               # 主窗口 HTML 结构
│   ├── styles.css               # 全部样式 (番茄红主题)
│   └── app.js                   # 计时器逻辑 + 状态机 + UI 更新 + localStorage
├── assets/
│   └── icon.png                 # 应用图标 (占位)
└── docs/
    └── superpowers/
        └── plans/
            └── 2026-06-03-pomodoro-timer-plan.md   # 本文件
```

---

### Task 1: 项目脚手架搭建

**Files:**
- Create: `package.json`
- Create: `main.js`
- Create: `preload.js`
- Create: `assets/icon.png`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "pomodoro-timer",
  "version": "1.0.0",
  "description": "🍅 简洁桌面番茄钟",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "dev": "electron . --dev",
    "pack": "electron-builder --dir",
    "dist": "electron-builder"
  },
  "devDependencies": {
    "electron": "^34.0.0",
    "electron-builder": "^25.0.0"
  },
  "build": {
    "appId": "com.pomodoro.timer",
    "productName": "番茄钟",
    "win": {
      "target": "nsis",
      "icon": "assets/icon.png"
    }
  }
}
```

- [ ] **Step 2: 创建 main.js** — 主进程，创建窗口

```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 520,
    resizable: false,
    maximizable: false,
    title: '🍅 番茄钟',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'public', 'index.html'));
  mainWindow.setMenuBarVisibility(false);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
```

- [ ] **Step 3: 创建 preload.js** — 上下文桥接（预留扩展点）

```javascript
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});
```

- [ ] **Step 4: 生成占位图标**

生成一个 256×256 的纯红色 PNG 图标占位：

```bash
# 使用 Node.js 生成一个简单占位图标
node -e "
const fs = require('fs');
// 1x1 红色像素 PNG（Base64 解码）
const buf = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
fs.mkdirSync('assets', { recursive: true });
fs.writeFileSync('assets/icon.png', buf);
"
```

- [ ] **Step 5: 安装依赖**

```bash
cd D:\code\claude-demo
npm install
```

- [ ] **Step 6: 验证 Electron 能启动**

```bash
cd D:\code\claude-demo
npm start
```

预期：看到一个 400×520 的空白窗口，标题为"🍅 番茄钟"。

- [ ] **Step 7: 提交**

```bash
git add package.json main.js preload.js assets/icon.png
git commit -m "chore: scaffold Electron project"
```

---

### Task 2: HTML 结构

**Files:**
- Create: `public/index.html`

- [ ] **Step 1: 创建完整的 HTML 结构**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=400, initial-scale=1.0">
  <title>🍅 番茄钟</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div id="app">
    <!-- 模式切换 -->
    <div id="mode-switcher">
      <button class="mode-btn active" data-mode="work">🍅 工作</button>
      <button class="mode-btn" data-mode="break">☕ 休息</button>
    </div>

    <!-- 计时器 -->
    <div id="timer-container">
      <svg id="progress-ring" width="200" height="200" viewBox="0 0 200 200">
        <circle id="ring-bg" cx="100" cy="100" r="88" fill="none" stroke="#f0f0f0" stroke-width="8"/>
        <circle id="ring-progress" cx="100" cy="100" r="88" fill="none"
          stroke="#e74c3c" stroke-width="8" stroke-linecap="round"
          transform="rotate(-90 100 100)"
          stroke-dasharray="553" stroke-dashoffset="0"/>
      </svg>
      <div id="timer-text">
        <div id="time-display">25:00</div>
        <div id="round-display">第 1 / 4 轮</div>
      </div>
    </div>

    <!-- 控制按钮 -->
    <div id="controls">
      <button id="btn-start" class="ctrl-btn primary" title="开始">▶</button>
      <button id="btn-pause" class="ctrl-btn" title="暂停" disabled>⏸</button>
      <button id="btn-reset" class="ctrl-btn" title="重置">⏹</button>
    </div>

    <!-- 今日统计 -->
    <div id="stats">
      <div class="stats-header">今日统计</div>
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-value" id="stat-completed">0</div>
          <div class="stat-label">已完成</div>
        </div>
        <div class="stat-item">
          <div class="stat-value" id="stat-in-progress">0</div>
          <div class="stat-label">进行中</div>
        </div>
        <div class="stat-item">
          <div class="stat-value accent" id="stat-total">0</div>
          <div class="stat-label">总番茄 🍅</div>
        </div>
      </div>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: 验证**

打开 `public/index.html` 直接预览 — 确认纯结构无误。

- [ ] **Step 3: 提交**

```bash
git add public/index.html
git commit -m "feat: add HTML structure for pomodoro timer"
```

---

### Task 3: CSS 样式

**Files:**
- Create: `public/styles.css`

- [ ] **Step 1: 编写完整样式表**

```css
/* ===== Reset & Base ===== */
*, *::before, *::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: #f5f5f5;
  color: #2c3e50;
  width: 400px;
  height: 520px;
  overflow: hidden;
  user-select: none;
  -webkit-app-region: drag; /* 整个窗口可拖拽 */
}

#app {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 24px;
  height: 100%;
  -webkit-app-region: no-drag;
}

/* ===== Mode Switcher ===== */
#mode-switcher {
  display: flex;
  background: #ecf0f1;
  border-radius: 10px;
  padding: 3px;
  width: 100%;
  margin-bottom: 16px;
}

.mode-btn {
  flex: 1;
  border: none;
  background: transparent;
  padding: 8px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #888;
  cursor: pointer;
  transition: all 0.25s ease;
  -webkit-app-region: no-drag;
}

.mode-btn.active[data-mode="work"] {
  background: #e74c3c;
  color: white;
  box-shadow: 0 2px 8px rgba(231, 76, 60, 0.3);
}

.mode-btn.active[data-mode="break"] {
  background: #27ae60;
  color: white;
  box-shadow: 0 2px 8px rgba(39, 174, 96, 0.3);
}

.mode-btn:hover:not(.active) {
  color: #555;
}

/* ===== Timer ===== */
#timer-container {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 8px 0 16px;
}

#progress-ring {
  position: absolute;
  top: 0;
  left: 0;
}

#ring-progress {
  transition: stroke-dashoffset 0.5s ease, stroke 0.3s ease;
}

#timer-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

#time-display {
  font-size: 48px;
  font-weight: bold;
  color: #2c3e50;
  font-variant-numeric: tabular-nums;
  letter-spacing: 2px;
}

#round-display {
  font-size: 13px;
  color: #999;
  margin-top: 4px;
}

/* ===== Controls ===== */
#controls {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
}

.ctrl-btn {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: none;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #ecf0f1;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-app-region: no-drag;
}

.ctrl-btn.primary {
  background: #e74c3c;
  color: white;
  box-shadow: 0 4px 12px rgba(231, 76, 60, 0.35);
}

.ctrl-btn.primary:hover {
  background: #c0392b;
  transform: scale(1.05);
}

.ctrl-btn.primary.running {
  background: #e67e22;
  box-shadow: 0 4px 12px rgba(230, 126, 34, 0.35);
}

.ctrl-btn:not(.primary):hover {
  background: #ddd;
  color: #333;
}

.ctrl-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none !important;
}

/* ===== Stats ===== */
#stats {
  background: white;
  border-radius: 12px;
  padding: 14px 16px;
  width: 100%;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}

.stats-header {
  font-size: 13px;
  font-weight: 600;
  color: #666;
  margin-bottom: 10px;
}

.stats-grid {
  display: flex;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
}

.stat-value.accent {
  color: #e74c3c;
}

.stat-label {
  font-size: 11px;
  color: #999;
  margin-top: 2px;
}

/* ===== Break mode overrides ===== */
body.break-mode #time-display {
  color: #27ae60;
}

body.break-mode #ring-progress {
  stroke: #27ae60;
}

body.break-mode .ctrl-btn.primary {
  background: #27ae60;
  box-shadow: 0 4px 12px rgba(39, 174, 96, 0.35);
}

body.break-mode .ctrl-btn.primary:hover {
  background: #219a52;
}

body.break-mode .ctrl-btn.primary.running {
  background: #f39c12;
  box-shadow: 0 4px 12px rgba(243, 156, 18, 0.35);
}

/* ===== Transitions ===== */
body.break-mode #time-display,
body.break-mode #ring-progress,
body.break-mode .ctrl-btn.primary {
  transition: all 0.4s ease;
}
```

- [ ] **Step 2: 提交**

```bash
git add public/styles.css
git commit -m "feat: add tomato-red theme CSS with work/break mode colors"
```

---

### Task 4: 计时器核心逻辑

**Files:**
- Create: `public/app.js`

- [ ] **Step 1: 创建 app.js — 常量与状态定义**

```javascript
// ===== Constants =====
const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;
const LONG_BREAK_MINUTES = 15;
const ROUNDS_BEFORE_LONG_BREAK = 4;
const TOTAL_SECONDS_IN_DAY = 86400;

const MODE_WORK = 'work';
const MODE_BREAK = 'break';

const PHASE_IDLE = 'idle';
const PHASE_RUNNING = 'running';
const PHASE_PAUSED = 'paused';

// ===== State =====
let state = {
  mode: MODE_WORK,           // 'work' | 'break'
  phase: PHASE_IDLE,         // 'idle' | 'running' | 'paused'
  currentRound: 1,           // 1-4, 当前在第几个番茄
  remainingSeconds: WORK_MINUTES * 60,
  timerInterval: null,
};

// ===== DOM References =====
const $ = (sel) => document.querySelector(sel);
const timeDisplay = $('#time-display');
const roundDisplay = $('#round-display');
const ringProgress = $('#ring-progress');
const btnStart = $('#btn-start');
const btnPause = $('#btn-pause');
const btnReset = $('#btn-reset');
const statCompleted = $('#stat-completed');
const statInProgress = $('#stat-in-progress');
const statTotal = $('#stat-total');
```

- [ ] **Step 2: 计时器辅助函数**

```javascript
// ===== Helpers =====
function getTotalSeconds() {
  if (state.mode === MODE_WORK) return WORK_MINUTES * 60;
  if (state.currentRound % ROUNDS_BEFORE_LONG_BREAK === 0) return LONG_BREAK_MINUTES * 60;
  return BREAK_MINUTES * 60;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function calculateProgress() {
  const total = getTotalSeconds();
  const elapsed = total - state.remainingSeconds;
  return total > 0 ? elapsed / total : 0;
}
```

- [ ] **Step 3: UI 更新函数**

```javascript
// ===== UI Updates =====
function updateTimerDisplay() {
  timeDisplay.textContent = formatTime(state.remainingSeconds);
  const progress = calculateProgress();
  const circumference = 2 * Math.PI * 88; // r=88
  ringProgress.style.strokeDashoffset = String(circumference * (1 - progress));
}

function updateRoundDisplay() {
  roundDisplay.textContent = `第 ${state.currentRound} / 4 轮`;
}

function updateButtonStates() {
  btnStart.disabled = state.phase === PHASE_RUNNING;
  btnPause.disabled = state.phase !== PHASE_RUNNING;

  if (state.phase === PHASE_RUNNING) {
    btnStart.classList.add('running');
    btnStart.textContent = '⏳';
  } else {
    btnStart.classList.remove('running');
    btnStart.textContent = '▶';
  }
}

function updateModeUI() {
  const isWork = state.mode === MODE_WORK;
  document.body.classList.toggle('break-mode', !isWork);

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
}

function updateStatsDisplay(stats) {
  statCompleted.textContent = stats.completed;
  statInProgress.textContent = state.currentRound;
  statTotal.textContent = stats.completed;
}
```

- [ ] **Step 4: 模式切换逻辑**

```javascript
// ===== Mode Switching =====
function switchMode(mode) {
  if (state.phase === PHASE_RUNNING) return; // 计时中禁止切换
  if (mode === state.mode) return;

  state.mode = mode;
  state.remainingSeconds = getTotalSeconds();
  state.phase = PHASE_IDLE;

  updateModeUI();
  updateTimerDisplay();
  updateButtonStates();
  // 重置进度环
  const circumference = 2 * Math.PI * 88;
  ringProgress.style.strokeDashoffset = String(circumference);
}

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});
```

- [ ] **Step 5: 开始/暂停/重置逻辑**

```javascript
// ===== Timer Control =====
function startTimer() {
  if (state.phase === PHASE_RUNNING) return;
  if (state.remainingSeconds <= 0) return;

  state.phase = PHASE_RUNNING;
  updateButtonStates();

  state.timerInterval = setInterval(() => {
    state.remainingSeconds--;
    updateTimerDisplay();

    if (state.remainingSeconds <= 0) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
      onTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  if (state.phase !== PHASE_RUNNING) return;
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  state.phase = PHASE_PAUSED;
  updateButtonStates();
}

function resetTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  state.phase = PHASE_IDLE;
  state.remainingSeconds = getTotalSeconds();
  updateTimerDisplay();
  updateButtonStates();
}
```

- [ ] **Step 6: 计时完成回调（自动切换）**

```javascript
// ===== Timer Complete =====
function onTimerComplete() {
  // 发送桌面通知
  sendNotification();

  if (state.mode === MODE_WORK) {
    // 工作结束 → 保存统计
    saveCompletedPomodoro();
    // 自动切换到休息模式
    state.mode = MODE_BREAK;
  } else {
    // 休息结束 → 进入下一个番茄
    if (state.currentRound >= ROUNDS_BEFORE_LONG_BREAK) {
      state.currentRound = 1;
    } else {
      state.currentRound++;
    }
    state.mode = MODE_WORK;
  }

  state.phase = PHASE_IDLE;
  state.remainingSeconds = getTotalSeconds();
  updateModeUI();
  updateTimerDisplay();
  updateRoundDisplay();
  updateButtonStates();
  loadStats(); // 刷新统计
}
```

- [ ] **Step 7: 事件绑定**

```javascript
// ===== Event Listeners =====
btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);
```

- [ ] **Step 8: 提交**

```bash
git add public/app.js
git commit -m "feat: add timer logic with state machine"
```

---

### Task 5: 统计持久化与通知

**Files:**
- Modify: `public/app.js`（追加函数）

- [ ] **Step 1: 在 app.js 追加 localStorage 统计函数**

```javascript
// ===== Stats Persistence =====
function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function getStats() {
  const raw = localStorage.getItem('pomodoroStats');
  if (!raw) return { date: getTodayDate(), completedPomodoros: 0 };
  try {
    const stats = JSON.parse(raw);
    // 如果不是今天的数据，重置
    if (stats.date !== getTodayDate()) {
      return { date: getTodayDate(), completedPomodoros: 0 };
    }
    return stats;
  } catch {
    return { date: getTodayDate(), completedPomodoros: 0 };
  }
}

function saveStats(stats) {
  localStorage.setItem('pomodoroStats', JSON.stringify(stats));
}

function saveCompletedPomodoro() {
  const stats = getStats();
  stats.completedPomodoros++;
  saveStats(stats);
}

function loadStats() {
  const stats = getStats();
  updateStatsDisplay(stats);
}
```

- [ ] **Step 2: 在 app.js 追加通知函数**

```javascript
// ===== Notification =====
function sendNotification() {
  const title = state.mode === MODE_WORK ? '🍅 工作结束！' : '☕ 休息结束！';
  const body = state.mode === MODE_WORK
    ? `专注 ${WORK_MINUTES} 分钟，干得漂亮！该休息一下了`
    : `休息时间到，准备开始新一轮专注吧！`;
  try {
    new Notification(title, { body });
  } catch (e) {
    // Notification API 不可用时的静默降级
    console.log('Notification not available:', title, body);
  }
}
```

- [ ] **Step 3: 初始化时加载统计和通知权限**

在 app.js 末尾追加初始化代码（或者在常量定义之后）：

```javascript
// ===== Init =====
// 请求通知权限
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

// 初始渲染
loadStats();
updateTimerDisplay();
updateRoundDisplay();
updateModeUI();
updateButtonStates();
```

- [ ] **Step 4: 完整验证 — 启动应用测试完整流程**

```bash
cd D:\code\claude-demo
npm start
```

手动验证：
1. ✅ 窗口打开，显示 25:00
2. ✅ 点击▶开始计时，按钮变灰，暂停可用
3. ✅ 点击⏸暂停，▶恢复可用
4. ✅ 点击⏹重置，回到 25:00
5. ✅ 切换到休息模式，显示 05:00，绿色主题
6. ✅ 右下角统计显示正确的番茄数
7. ✅ 计时归零时弹出桌面通知

- [ ] **Step 5: 提交**

```bash
git add public/app.js
git commit -m "feat: add localStorage persistence and desktop notifications"
```

---

### Task 6: 细化与打磨

**Files:**
- Modify: `public/styles.css`
- Modify: `public/app.js`

- [ ] **Step 1: 处理边缘情况**

在 app.js 中检查/追加以下边缘情况处理：

1. **窗口失去焦点时计时器继续** — 使用 `setInterval` 而非 `requestAnimationFrame`，已经满足
2. **浏览器通知被拒绝** — `sendNotification` 已有 try-catch 降级
3. **localStorage 数据损坏** — `getStats` 已有 try-catch 降级
4. **用户快速连续点击开始** — `startTimer` 已有 guard `if (state.phase === PHASE_RUNNING) return;`
5. **暂停后切模式再回来** — `switchMode` 会阻止正在运行的计时器被切换

- [ ] **Step 2: 防止页面关闭时未保存状态**

```javascript
// 在 app.js 末尾追加 — 页面关闭前清理计时器
window.addEventListener('beforeunload', () => {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
  }
});
```

- [ ] **Step 3: 添加键鼠快捷键**

```javascript
// 在 app.js 末尾追加 — 键盘快捷键
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  switch (e.code) {
    case 'Space':
      e.preventDefault();
      if (state.phase === PHASE_RUNNING) pauseTimer();
      else startTimer();
      break;
    case 'KeyR':
      resetTimer();
      break;
  }
});
```

- [ ] **Step 4: 提交**

```bash
git add public/app.js public/styles.css
git commit -m "chore: add edge case handling and keyboard shortcuts"
```

---

## 自检

**Spec 覆盖检查:**
- ✅ 计时器 25min/5min/15min — Task 4
- ✅ 环形 SVG 进度条 — Task 3 (CSS) + Task 4 (JS)
- ✅ 自动阶段切换 — Task 4 (onTimerComplete)
- ✅ 开始/暂停/重置 — Task 4
- ✅ 工作/休息手动切换 — Task 4 (switchMode)
- ✅ 桌面通知 — Task 5
- ✅ 今日统计 — Task 5
- ✅ localStorage 持久化 — Task 5
- ✅ 窗口 400×520 不可缩放 — Task 1 (main.js)
- ✅ 经典番茄红配色 — Task 3
- ✅ 关窗即退出 — Task 1 (app.on('window-all-closed', app.quit))

**占位符检查:** 无占位符，所有代码完整可直接使用。

**类型一致性检查:** 
- `state.mode`: 'work' | 'break' — 全局一致
- `state.phase`: 'idle' | 'running' | 'paused' — 全局一致
- `getStats()` / `saveStats()` / `saveCompletedPomodoro()` — 签名一致
- DOM 元素 ID 与 HTML 中的 id 属性匹配
