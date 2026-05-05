import './style.css';
import { createIcons, Home, BarChart2, Award, Settings, Flame, Lock, CalendarX2 } from 'lucide';
import Chart from 'chart.js/auto';
import confetti from 'canvas-confetti';
import { loadState, saveState } from './js/storage';
import { calculateDailyGoal } from './js/goalCalculator';

// --- Initialization ---
let state = loadState();

// Initialize Icons
const initIcons = () => {
  createIcons({
    icons: { Home, BarChart2, Award, Settings, Flame, Lock, CalendarX2 }
  });
};

// --- UI Elements ---
const progressCircle = document.getElementById('progressCircle');
const currentPercentText = document.getElementById('currentPercent');
const currentVolumeText = document.getElementById('currentVolumeText');
const goalText = document.getElementById('goalText');
const streakCountHeader = document.getElementById('streakCountHeader');
const toastContainer = document.getElementById('toastContainer');
const scoreValue = document.getElementById('scoreValue');
const hydrationScorePill = document.getElementById('hydrationScore');

// --- Functions ---

const updateProgressUI = () => {
  const percentage = Math.min((state.currentIntake / state.dailyGoal) * 100, 100);
  const offset = 660 - (660 * percentage) / 100;
  
  // Force re-animation by resetting offset briefly
  progressCircle.style.transition = 'none';
  const currentOffset = progressCircle.style.strokeDashoffset;
  progressCircle.style.strokeDashoffset = currentOffset;
  progressCircle.getBoundingClientRect(); // Flush CSS
  progressCircle.style.transition = 'stroke-dashoffset 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)';
  progressCircle.style.strokeDashoffset = offset;
  
  currentPercentText.innerText = `${Math.floor(percentage)}%`;
  currentVolumeText.innerText = `${state.currentIntake} ml`;
  goalText.innerText = `Daily Goal: ${state.dailyGoal} ml`;

  updateHydrationScore();

  if (percentage >= 100 && !state.goalReachedToday) {
    state.goalReachedToday = true;
    checkBadges(); // Check for 'Goal Crusher'
    triggerCelebration();
  }
};

const updateHydrationScore = () => {
  const todayPct = Math.min((state.currentIntake / state.dailyGoal) * 100, 100);
  const streakPts = Math.min(state.streak * 5, 30); // 30 pts max
  const todayPts = (todayPct / 100) * 40; // 40 pts max
  
  // Weekly consistency (last 7 days hit goal)
  const historyArray = Object.values(state.history);
  const last7Days = historyArray.slice(-7);
  const perfectDays = last7Days.filter(d => (typeof d === 'object' ? d.total : d) >= state.dailyGoal).length;
  const consistencyPts = (perfectDays / 7) * 30; // 30 pts max
  
  const totalScore = Math.round(streakPts + todayPts + consistencyPts);
  
  // Animate number
  animateValue(scoreValue, parseInt(scoreValue.innerText), totalScore, 800);
  
  // Color logic
  hydrationScorePill.classList.remove('score-low', 'score-mid', 'score-high');
  if (totalScore < 40) hydrationScorePill.classList.add('score-low');
  else if (totalScore < 70) hydrationScorePill.classList.add('score-mid');
  else hydrationScorePill.classList.add('score-high');
};

const animateValue = (obj, start, end, duration) => {
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
};

const triggerCelebration = () => {
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#38bdf8', '#06b6d4', '#f59e0b', '#ffffff']
  });
};

const showToast = (message) => {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerText = message;
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.remove();
  }, 2500);
};

const logWater = (amount) => {
  if (amount <= 0) return;
  const now = Date.now();
  const today = new Date().toDateString();
  
  if (!state.history[today]) state.history[today] = { total: 0, logs: [] };
  if (typeof state.history[today] === 'number') {
    state.history[today] = { total: state.history[today], logs: [] };
  }
  
  state.currentIntake += amount;
  state.history[today].total = state.currentIntake;
  state.history[today].logs.push({ amount, time: now });
  
  saveState(state);
  
  updateProgressUI();
  updateChart();
  checkBadges();
  showToast(`+${amount}ml Logged`);
};

// --- Badge Logic ---
const BADGES = [
  { id: 'first-drop', name: 'First Drop', desc: 'Log water for the first time', icon: '🌊' },
  { id: 'on-fire', name: 'On Fire', desc: 'Reach a 3-day streak', icon: '🔥' },
  { id: 'streak-king', name: 'Streak King', desc: 'Reach a 7-day streak', icon: '👑' },
  { id: 'goal-crusher', name: 'Goal Crusher', desc: 'Hit 100% goal in a day', icon: '💯' },
  { id: 'early-bird', name: 'Early Bird', desc: 'Log water before 9 AM', icon: '🌅' },
  { id: 'hydration-hero', name: 'Hydration Hero', desc: 'Hit goal 7 days in a row', icon: '🏆' }
];

const checkBadges = () => {
  let newlyUnlocked = [];
  const today = new Date().toDateString();
  const dayData = state.history[today];
  
  // First Drop
  if (!state.badges.includes('first-drop')) newlyUnlocked.push('first-drop');
  
  // On Fire (3-day streak)
  if (state.streak >= 3 && !state.badges.includes('on-fire')) newlyUnlocked.push('on-fire');
  
  // Streak King (7-day streak)
  if (state.streak >= 7 && !state.badges.includes('streak-king')) newlyUnlocked.push('streak-king');
  
  // Goal Crusher
  if (state.currentIntake >= state.dailyGoal && !state.badges.includes('goal-crusher')) newlyUnlocked.push('goal-crusher');
  
  // Early Bird (log before 9 AM)
  if (!state.badges.includes('early-bird') && dayData && dayData.logs) {
    const hasEarlyLog = dayData.logs.some(l => new Date(l.time).getHours() < 9);
    if (hasEarlyLog) newlyUnlocked.push('early-bird');
  }
  
  // Hydration Hero (7 perfect days in a row)
  if (!state.badges.includes('hydration-hero')) {
    const historyArray = Object.values(state.history);
    const last7Days = historyArray.slice(-7);
    if (last7Days.length === 7 && last7Days.every(d => (typeof d === 'object' ? d.total : d) >= state.dailyGoal)) {
      newlyUnlocked.push('hydration-hero');
    }
  }

  if (newlyUnlocked.length > 0) {
    state.badges = [...new Set([...state.badges, ...newlyUnlocked])];
    saveState(state);
    newlyUnlocked.forEach(id => {
      const b = BADGES.find(x => x.id === id);
      showToast(`🏆 Badge Unlocked: ${b.name}`);
    });
    renderRewards();
  }
};

const renderRewards = () => {
  const grid = document.getElementById('badgesGrid');
  const countText = document.getElementById('badgesCountText');
  const progressBar = document.getElementById('badgesProgressBar');
  
  if (!grid) return;
  
  countText.innerText = `${state.badges.length} of ${BADGES.length} badges unlocked`;
  progressBar.style.width = `${(state.badges.length / BADGES.length) * 100}%`;
  
  grid.innerHTML = BADGES.map(badge => {
    const isUnlocked = state.badges.includes(badge.id);
    return `
      <div class="badge-card ${isUnlocked ? 'badge-unlocked' : 'badge-locked'}">
        ${!isUnlocked ? '<div class="lock-overlay"><i data-lucide="lock" style="width:14px;"></i></div>' : ''}
        <div class="badge-icon-wrapper">${badge.icon}</div>
        <div class="badge-name">${badge.name}</div>
        <div class="badge-desc">${badge.desc}</div>
      </div>
    `;
  }).join('');
  
  initIcons();
};

// --- Quick Log Logic ---
document.querySelectorAll('.log-btn:not(.custom-btn)').forEach(btn => {
  btn.onclick = () => logWater(parseInt(btn.dataset.amount));
});

// Custom Input Logic
const customBtn = document.getElementById('customBtn');
const customInputWrapper = document.getElementById('customInputWrapper');
const customInput = document.getElementById('customInput');
const customSubmit = document.getElementById('customSubmit');

customBtn.onclick = () => {
  customInputWrapper.classList.add('active');
  customInput.focus();
};

const submitCustomLog = () => {
  const val = parseInt(customInput.value);
  if (val && val > 0) {
    logWater(val);
  }
  customInput.value = '';
  customInputWrapper.classList.remove('active');
};

customSubmit.onclick = submitCustomLog;
customInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') submitCustomLog();
});

// Hide custom input if clicking outside
document.addEventListener('click', (e) => {
  if (!customBtn.contains(e.target) && !customInputWrapper.contains(e.target)) {
    customInputWrapper.classList.remove('active');
  }
});

// --- Chart Setup ---
let myChart;
const initChart = () => {
  const ctx = document.getElementById('weeklyChart').getContext('2d');
  
  // Dummy data
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const baseData = [2100, 2400, 1800, 1200, 2600, state.currentIntake, 0];
  const goal = state.dailyGoal;

  myChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: baseData,
        backgroundColor: (context) => {
          const index = context.dataIndex;
          const val = context.dataset.data[index];
          if (index === 5) { // Today
            const gradient = ctx.createLinearGradient(0, context.chart.chartArea?.bottom || 0, 0, context.chart.chartArea?.top || 0);
            gradient.addColorStop(0, '#06b6d4');
            gradient.addColorStop(1, '#38bdf8');
            return gradient;
          } else if (val >= goal) {
            return 'rgba(56, 189, 248, 0.4)'; // Completed
          } else if (val > 0) {
            return 'rgba(255, 255, 255, 0.1)'; // Missed
          }
          return 'transparent'; // Future
        },
        borderRadius: 6,
        barThickness: 16
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        y: { display: false, min: 0, max: 3000 },
        x: { 
          grid: { display: false },
          border: { display: false },
          ticks: { color: 'rgba(255,255,255,0.45)', font: { family: 'Space Grotesk', size: 10, weight: 'bold' } }
        }
      },
      layout: { padding: 0 }
    }
  });
};

const updateChart = () => {
  if (myChart) {
    myChart.data.datasets[0].data[5] = state.currentIntake;
    // Goal line reference might change, redraw
    myChart.update();
  }
};

// --- View Navigation & Routing ---
const switchView = (targetViewId) => {
  // Update nav buttons
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
    if (item.dataset.tab === targetViewId.replace('view-', '')) {
      item.classList.add('active');
    }
  });

  // Update views
  document.querySelectorAll('.view').forEach(view => {
    view.classList.remove('active-view');
  });
  document.getElementById(targetViewId).classList.add('active-view');
};

document.querySelectorAll('.nav-item').forEach(item => {
  item.onclick = (e) => {
    e.preventDefault();
    const target = `view-${item.dataset.tab}`;
    switchView(target);
    if (item.dataset.tab === 'rewards') renderRewards();
    if (item.dataset.tab === 'history') renderHistory();
  };
});

const renderHistory = (range = 'week') => {
  const list = document.getElementById('historyList');
  const bestDayVal = document.getElementById('bestDayVal');
  const monthTotalVal = document.getElementById('monthTotalVal');
  const perfectDaysVal = document.getElementById('perfectDaysVal');
  
  if (!list) return;
  
  const historyEntries = Object.entries(state.history).sort((a, b) => new Date(b[0]) - new Date(a[0]));
  
  // Stats
  const volumes = historyEntries.map(([_, v]) => (typeof v === 'object' ? v.total : v));
  const bestDay = volumes.length > 0 ? Math.max(...volumes) : 0;
  bestDayVal.innerText = `${bestDay}ml`;
  
  const thisMonth = new Date().getMonth();
  const monthLogs = historyEntries.filter(([d, _]) => new Date(d).getMonth() === thisMonth);
  const monthTotal = monthLogs.reduce((acc, [_, v]) => acc + (typeof v === 'object' ? v.total : v), 0);
  monthTotalVal.innerText = `${(monthTotal / 1000).toFixed(1)}L`;
  
  const perfectDays = historyEntries.filter(([_, v]) => (typeof v === 'object' ? v.total : v) >= state.dailyGoal).length;
  perfectDaysVal.innerText = perfectDays;

  // Filter list
  const now = new Date();
  const filtered = historyEntries.filter(([d, _]) => {
    const date = new Date(d);
    if (range === 'week') {
      const diff = (now - date) / (1000 * 60 * 60 * 24);
      return diff <= 7;
    }
    return date.getMonth() === thisMonth;
  });

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <i data-lucide="calendar-x2" class="empty-icon"></i>
        <p>No logs found for this period</p>
      </div>
    `;
    initIcons();
    return;
  }

  list.innerHTML = filtered.map(([date, data]) => {
    const total = typeof data === 'object' ? data.total : data;
    const pct = Math.min((total / state.dailyGoal) * 100, 100);
    return `
      <div class="glass-card" style="margin-bottom: 12px; padding: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 14px; font-weight: 700;">${date === new Date().toDateString() ? 'Today' : date}</div>
          <div style="font-size: 12px; color: var(--text-muted);">${total}ml / ${state.dailyGoal}ml</div>
        </div>
        <div style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; color: ${pct >= 100 ? 'var(--primary)' : 'var(--text-muted)'}">${Math.round(pct)}%</div>
      </div>
    `;
  }).join('');
};

// History tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderHistory(btn.dataset.tab);
  };
});

// View All History Link
document.getElementById('viewHistory').onclick = (e) => {
  e.preventDefault();
  switchView('view-history');
  renderHistory();
};

// --- Settings Logic ---
const weightInput = document.getElementById('weightInput');
const activityInput = document.getElementById('activityInput');
const climateInput = document.getElementById('climateInput');
const saveSettingsBtn = document.getElementById('saveSettings');
const manualGoalInput = document.getElementById('manualGoalInput');

const initSettingsForm = () => {
  weightInput.value = state.weight || 70;
  activityInput.value = state.activity || 'moderate';
  climateInput.value = state.climate || 'cool';
  manualGoalInput.value = state.manualGoal || '';
};

saveSettingsBtn.onclick = () => {
  state.weight = parseFloat(weightInput.value) || 70;
  state.activity = activityInput.value;
  state.climate = climateInput.value;
  state.manualGoal = manualGoalInput.value ? parseInt(manualGoalInput.value) : null;
  
  // Calculate new goal (if no manual goal)
  if (state.manualGoal) {
    state.dailyGoal = state.manualGoal;
  } else {
    state.dailyGoal = calculateDailyGoal(state.weight, state.activity, state.climate);
  }
  saveState(state);
  
  updateProgressUI();
  updateChart(); // Important to update chart if goal changed
  
  showToast('Goal Updated!');
  
  // Navigate back to home to see the changes
  setTimeout(() => switchView('view-home'), 500);
};

// Reminder toggle
const reminderToggle = document.getElementById('reminderToggle');
const nextReminderText = document.getElementById('nextReminderText');

reminderToggle.addEventListener('change', (e) => {
  if (e.target.checked) {
    nextReminderText.innerText = "Next: 3:00 PM · Every 2h";
    nextReminderText.style.opacity = "1";
    showToast('Reminders On');
  } else {
    nextReminderText.innerText = "Reminders are off";
    nextReminderText.style.opacity = "0.5";
    showToast('Reminders Off');
  }
});


// --- App Start ---
window.onload = () => {
  initIcons();
  
  // Set stroke-dashoffset to max on load, then animate
  progressCircle.style.strokeDashoffset = 660;
  
  // Small delay to allow CSS transition to apply on mount
  setTimeout(() => {
    updateProgressUI();
  }, 50);

  initChart();
  initSettingsForm();
  renderRewards();
  renderHistory();
  
  streakCountHeader.innerText = `${state.streak} Days`;
};
