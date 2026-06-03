// ===== Constants =====
const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;
const LONG_BREAK_MINUTES = 15;
const ROUNDS_BEFORE_LONG_BREAK = 4;

const MODE_WORK = 'work';
const MODE_BREAK = 'break';

const PHASE_IDLE = 'idle';
const PHASE_RUNNING = 'running';
const PHASE_PAUSED = 'paused';

// ===== State =====
let state = {
  mode: MODE_WORK,
  phase: PHASE_IDLE,
  currentRound: 1,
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

// ===== UI Updates =====
function updateTimerDisplay() {
  timeDisplay.textContent = formatTime(state.remainingSeconds);
  const progress = calculateProgress();
  const circumference = 2 * Math.PI * 88;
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

// ===== Mode Switching =====
function switchMode(mode) {
  if (state.phase === PHASE_RUNNING) return;
  if (mode === state.mode) return;

  state.mode = mode;
  state.remainingSeconds = getTotalSeconds();
  state.phase = PHASE_IDLE;

  updateModeUI();
  updateTimerDisplay();
  updateButtonStates();

  const circumference = 2 * Math.PI * 88;
  ringProgress.style.strokeDashoffset = String(circumference);
}

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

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

// ===== Timer Complete =====
function onTimerComplete() {
  sendNotification();

  if (state.mode === MODE_WORK) {
    saveCompletedPomodoro();
    state.mode = MODE_BREAK;
  } else {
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
  loadStats();
}

// ===== Stats Persistence =====
function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function getStats() {
  const raw = localStorage.getItem('pomodoroStats');
  if (!raw) return { date: getTodayDate(), completedPomodoros: 0 };
  try {
    const stats = JSON.parse(raw);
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
  updateStatsDisplay({ completed: stats.completedPomodoros });
}

// ===== Notification =====
function sendNotification() {
  const title = state.mode === MODE_WORK ? '🍅 工作结束！' : '☕ 休息结束！';
  const body = state.mode === MODE_WORK
    ? `专注 ${WORK_MINUTES} 分钟，干得漂亮！该休息一下了`
    : `休息时间到，准备开始新一轮专注吧！`;
  try {
    new Notification(title, { body });
  } catch (e) {
    console.log('Notification:', title, body);
  }
}

// ===== Event Listeners =====
btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);

// ===== Keyboard Shortcuts =====
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  switch (e.code) {
    case 'Space':
      e.preventDefault();
      if (state.phase === PHASE_RUNNING) pauseTimer();
      else startTimer();
      break;
    case 'KeyR':
      if (!e.ctrlKey && !e.metaKey) resetTimer();
      break;
  }
});

// ===== Cleanup =====
window.addEventListener('beforeunload', () => {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
  }
});

// ===== Init =====
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

loadStats();
updateTimerDisplay();
updateRoundDisplay();
updateModeUI();
updateButtonStates();
