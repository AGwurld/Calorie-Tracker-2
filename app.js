/* ═══════════════════════════════════════════
   CalorieFlow — App Logic
   Vanilla JS · LocalStorage Persistence
   ═══════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── Constants ───
  const STORAGE_KEYS = {
    entries: 'cf_entries',
    settings: 'cf_settings',
    streak: 'cf_streak',
  };

  const MEAL_ICONS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const MEAL_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];

  const QUICK_ADDS = [
    { name: 'Banana', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
    { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: 'White Rice (1 cup)', calories: 206, protein: 4.3, carbs: 45, fat: 0.4 },
    { name: 'Egg (large)', calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8 },
    { name: 'Apple', calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
    { name: 'Greek Yogurt', calories: 100, protein: 17, carbs: 6, fat: 0.7 },
    { name: 'Salmon (100g)', calories: 208, protein: 20, carbs: 0, fat: 13 },
    { name: 'Avocado (half)', calories: 120, protein: 1.5, carbs: 6, fat: 11 },
    { name: 'Bread Slice', calories: 79, protein: 2.7, carbs: 15, fat: 1 },
    { name: 'Protein Shake', calories: 150, protein: 30, carbs: 5, fat: 2 },
    { name: 'Oatmeal (1 cup)', calories: 154, protein: 5.3, carbs: 27, fat: 2.6 },
    { name: 'Almonds (28g)', calories: 164, protein: 6, carbs: 6, fat: 14 },
  ];

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  // ─── State ───
  let currentDate = getTodayStr();
  let settings = loadSettings();

  // ─── DOM Refs ───
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Views & Nav
  const views = $$('.view');
  const navBtns = $$('.nav-btn');

  // Date nav
  const datePrev = $('#date-prev');
  const dateNext = $('#date-next');
  const dateLabel = $('#date-label');
  const dateSub = $('#date-subtitle');

  // Ring
  const ringProgress = $('#ring-progress');
  const ringConsumed = $('#ring-consumed');
  const ringRemaining = $('#ring-remaining');
  const legendGoal = $('#legend-goal');
  const legendConsumed = $('#legend-consumed');
  const legendRemaining = $('#legend-remaining');

  // Macros
  const proteinVal = $('#macro-protein-val');
  const carbsVal = $('#macro-carbs-val');
  const fatVal = $('#macro-fat-val');
  const proteinFill = $('#protein-fill');
  const carbsFill = $('#carbs-fill');
  const fatFill = $('#fat-fill');

  // Meals
  const mealGroups = $('#meal-groups');
  const emptyMeals = $('#empty-meals');

  // Log form
  const logForm = $('#log-form');
  const mealTypeBtns = $$('.meal-type-btn');
  const foodName = $('#food-name');
  const foodCalories = $('#food-calories');
  const foodServing = $('#food-serving');
  const foodProtein = $('#food-protein');
  const foodCarbs = $('#food-carbs');
  const foodFat = $('#food-fat');
  const quickAddGrid = $('#quick-add-grid');

  // History
  const barChart = $('#bar-chart');
  const historyList = $('#history-list');
  const emptyHistory = $('#empty-history');

  // Settings
  const settingGoal = $('#setting-goal');
  const settingProtein = $('#setting-protein');
  const settingCarbs = $('#setting-carbs');
  const settingFat = $('#setting-fat');
  const saveSettingsBtn = $('#save-settings-btn');
  const clearDataBtn = $('#clear-data-btn');

  // Mobile
  const hamburgerBtn = $('#hamburger-btn');
  const sidebar = $('#sidebar');
  const sidebarOverlay = $('#sidebar-overlay');
  const mobileAddBtn = $('#mobile-add-btn');

  // Modal
  const modalOverlay = $('#modal-overlay');
  const modalTitle = $('#modal-title');
  const modalMsg = $('#modal-msg');
  const modalCancel = $('#modal-cancel');
  const modalConfirm = $('#modal-confirm');

  // Toast
  const toastContainer = $('#toast-container');

  // Streak
  const streakCount = $('#streak-count');

  // ─── Init ───
  function init() {
    injectRingGradient();
    renderQuickAdds();
    populateSettings();
    bindEvents();
    switchView('dashboard');
    updateStreak();
  }

  // ─── SVG Gradient for ring ───
  function injectRingGradient() {
    const svg = document.querySelector('.ring-svg');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#6c5ce7" />
        <stop offset="50%" stop-color="#a29bfe" />
        <stop offset="100%" stop-color="#00cec9" />
      </linearGradient>
    `;
    svg.prepend(defs);
    ringProgress.setAttribute('stroke', 'url(#ring-gradient)');
  }

  // ─── Event Bindings ───
  function bindEvents() {
    // Navigation
    navBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        switchView(view);
        closeMobileSidebar();
      });
    });

    // Date nav
    datePrev.addEventListener('click', () => shiftDate(-1));
    dateNext.addEventListener('click', () => shiftDate(1));

    // Meal type selector
    mealTypeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        mealTypeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Log form submit
    logForm.addEventListener('submit', handleLogSubmit);

    // Settings
    saveSettingsBtn.addEventListener('click', handleSaveSettings);
    clearDataBtn.addEventListener('click', handleClearData);

    // Mobile
    hamburgerBtn.addEventListener('click', toggleMobileSidebar);
    sidebarOverlay.addEventListener('click', closeMobileSidebar);
    mobileAddBtn.addEventListener('click', () => {
      switchView('log');
      closeMobileSidebar();
    });

    // Empty add btn
    $('#empty-add-btn').addEventListener('click', () => switchView('log'));

    // Modal
    modalCancel.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closeMobileSidebar();
      }
    });
  }

  // ─── View Switching ───
  function switchView(viewName) {
    views.forEach((v) => v.classList.remove('active'));
    navBtns.forEach((b) => b.classList.remove('active'));

    const targetView = $(`#view-${viewName}`);
    const targetBtn = $(`[data-view="${viewName}"]`);

    if (targetView) targetView.classList.add('active');
    if (targetBtn) targetBtn.classList.add('active');

    if (viewName === 'dashboard') refreshDashboard();
    if (viewName === 'history') refreshHistory();
    if (viewName === 'settings') populateSettings();
  }

  // ─── Date Helpers ───
  function getTodayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function shiftDate(offset) {
    const d = new Date(currentDate + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    currentDate = d.toISOString().slice(0, 10);
    refreshDashboard();
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }

  function formatDateLong(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getDateLabel(dateStr) {
    const today = getTodayStr();
    if (dateStr === today) return 'Today';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (dateStr === yesterday.toISOString().slice(0, 10)) return 'Yesterday';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (dateStr === tomorrow.toISOString().slice(0, 10)) return 'Tomorrow';
    return formatDate(dateStr);
  }

  function getDayName(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }

  // ─── LocalStorage ───
  function loadEntries() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.entries)) || [];
    } catch {
      return [];
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
  }

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings));
      return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s));
    settings = s;
  }

  function getEntriesForDate(dateStr) {
    return loadEntries().filter((e) => e.date === dateStr);
  }

  // ─── Dashboard Refresh ───
  function refreshDashboard() {
    // Update date display
    dateLabel.textContent = getDateLabel(currentDate);
    dateSub.textContent = formatDateLong(currentDate);

    const entries = getEntriesForDate(currentDate);
    const totalCals = entries.reduce((s, e) => s + (e.calories || 0), 0);
    const totalProtein = entries.reduce((s, e) => s + (e.protein || 0), 0);
    const totalCarbs = entries.reduce((s, e) => s + (e.carbs || 0), 0);
    const totalFat = entries.reduce((s, e) => s + (e.fat || 0), 0);

    const goal = settings.calorieGoal;
    const remaining = Math.max(0, goal - totalCals);
    const percent = Math.min(totalCals / goal, 1);

    // Animate ring
    const circumference = 2 * Math.PI * 85; // ≈534.07
    const offset = circumference * (1 - percent);
    ringProgress.style.strokeDashoffset = offset;

    // Change ring color on overflow
    if (totalCals > goal) {
      ringProgress.style.filter = 'drop-shadow(0 0 8px rgba(255,107,107,0.5))';
    } else {
      ringProgress.style.filter = 'drop-shadow(0 0 8px rgba(108,92,231,0.35))';
    }

    // Ring text
    animateNumber(ringConsumed, totalCals);
    ringRemaining.textContent =
      totalCals > goal
        ? `${totalCals - goal} over goal`
        : `${remaining} remaining`;

    // Legend
    legendGoal.textContent = goal.toLocaleString();
    legendConsumed.textContent = totalCals.toLocaleString();
    legendRemaining.textContent =
      totalCals > goal ? `+${totalCals - goal}` : remaining.toLocaleString();

    // Macros
    proteinVal.textContent = `${Math.round(totalProtein)}g`;
    carbsVal.textContent = `${Math.round(totalCarbs)}g`;
    fatVal.textContent = `${Math.round(totalFat)}g`;

    const pPct = Math.min((totalProtein / settings.proteinGoal) * 100, 100);
    const cPct = Math.min((totalCarbs / settings.carbsGoal) * 100, 100);
    const fPct = Math.min((totalFat / settings.fatGoal) * 100, 100);

    proteinFill.style.width = `${pPct}%`;
    carbsFill.style.width = `${cPct}%`;
    fatFill.style.width = `${fPct}%`;

    // Meals
    renderMeals(entries);
  }

  // ─── Number Animation ───
  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;
    const duration = 600;
    const start = performance.now();

    function step(timestamp) {
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // ─── Render Meals ───
  function renderMeals(entries) {
    if (entries.length === 0) {
      mealGroups.style.display = 'none';
      emptyMeals.style.display = 'block';
      return;
    }

    mealGroups.style.display = 'block';
    emptyMeals.style.display = 'none';

    // Group by meal type
    const grouped = {};
    MEAL_ORDER.forEach((m) => (grouped[m] = []));
    entries.forEach((e) => {
      const type = e.mealType || 'snack';
      if (!grouped[type]) grouped[type] = [];
      grouped[type].push(e);
    });

    let html = '';
    MEAL_ORDER.forEach((type) => {
      const items = grouped[type];
      if (items.length === 0) return;
      const typeCals = items.reduce((s, e) => s + (e.calories || 0), 0);

      html += `
        <div class="meal-group">
          <div class="meal-group-header">
            <span class="meal-group-icon">${MEAL_ICONS[type]}</span>
            <span class="meal-group-name">${type}</span>
            <span class="meal-group-total">${typeCals} kcal</span>
          </div>
          ${items
            .map(
              (item) => `
            <div class="meal-entry" data-id="${item.id}">
              <div class="meal-entry-info">
                <div class="meal-entry-name">${escapeHtml(item.name)}</div>
                <div class="meal-entry-meta">
                  ${item.serving ? escapeHtml(item.serving) + ' · ' : ''}P: ${item.protein || 0}g · C: ${item.carbs || 0}g · F: ${item.fat || 0}g
                </div>
              </div>
              <span class="meal-entry-cals">${item.calories} kcal</span>
              <button class="meal-entry-delete" data-id="${item.id}" aria-label="Delete entry" title="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    });

    mealGroups.innerHTML = html;

    // Bind delete buttons
    mealGroups.querySelectorAll('.meal-entry-delete').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        deleteEntry(id);
      });
    });
  }

  // ─── Delete Entry ───
  function deleteEntry(id) {
    const entries = loadEntries().filter((e) => e.id !== id);
    saveEntries(entries);
    refreshDashboard();
    showToast('Entry deleted', 'success');
  }

  // ─── Log Submit ───
  function handleLogSubmit(e) {
    e.preventDefault();

    const activeMealBtn = document.querySelector('.meal-type-btn.active');
    const mealType = activeMealBtn ? activeMealBtn.dataset.meal : 'snack';

    const name = foodName.value.trim();
    const calories = parseInt(foodCalories.value) || 0;
    const serving = foodServing.value.trim();
    const protein = parseFloat(foodProtein.value) || 0;
    const carbs = parseFloat(foodCarbs.value) || 0;
    const fat = parseFloat(foodFat.value) || 0;

    if (!name || calories <= 0) {
      showToast('Please enter a food name and calories', 'error');
      return;
    }

    const entry = {
      id: generateId(),
      date: currentDate,
      mealType,
      name,
      calories,
      serving,
      protein,
      carbs,
      fat,
      timestamp: Date.now(),
    };

    const entries = loadEntries();
    entries.push(entry);
    saveEntries(entries);

    // Reset form
    logForm.reset();
    mealTypeBtns.forEach((b) => b.classList.remove('active'));
    mealTypeBtns[0].classList.add('active');

    showToast(`${name} added — ${calories} kcal`, 'success');
    updateStreak();

    // Switch to dashboard
    switchView('dashboard');
  }

  // ─── Quick Adds ───
  function renderQuickAdds() {
    quickAddGrid.innerHTML = QUICK_ADDS.map(
      (item) => `
      <button type="button" class="quick-add-btn" data-name="${escapeAttr(item.name)}" data-cal="${item.calories}" data-p="${item.protein}" data-c="${item.carbs}" data-f="${item.fat}">
        <span class="qa-name">${escapeHtml(item.name)}</span>
        <span class="qa-cals">${item.calories} kcal</span>
      </button>
    `
    ).join('');

    quickAddGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.quick-add-btn');
      if (!btn) return;

      foodName.value = btn.dataset.name;
      foodCalories.value = btn.dataset.cal;
      foodProtein.value = btn.dataset.p;
      foodCarbs.value = btn.dataset.c;
      foodFat.value = btn.dataset.f;

      // Subtle visual feedback
      btn.style.borderColor = 'var(--green)';
      btn.style.background = 'rgba(0,206,201,0.12)';
      setTimeout(() => {
        btn.style.borderColor = '';
        btn.style.background = '';
      }, 600);
    });
  }

  // ─── History ───
  function refreshHistory() {
    const allEntries = loadEntries();

    // Get unique dates sorted descending
    const datesSet = new Set(allEntries.map((e) => e.date));
    const dates = Array.from(datesSet).sort().reverse();

    // Bar chart — last 7 days
    renderBarChart(allEntries);

    // History list
    if (dates.length === 0) {
      historyList.style.display = 'none';
      emptyHistory.style.display = 'block';
      return;
    }

    historyList.style.display = 'flex';
    emptyHistory.style.display = 'none';

    historyList.innerHTML = dates
      .slice(0, 30)
      .map((date) => {
        const dayEntries = allEntries.filter((e) => e.date === date);
        const totalCals = dayEntries.reduce((s, e) => s + (e.calories || 0), 0);
        const totalP = dayEntries.reduce((s, e) => s + (e.protein || 0), 0);
        const totalC = dayEntries.reduce((s, e) => s + (e.carbs || 0), 0);
        const totalF = dayEntries.reduce((s, e) => s + (e.fat || 0), 0);

        return `
        <div class="history-day-card" data-date="${date}">
          <div class="history-day-top">
            <span class="history-date">${getDateLabel(date)}</span>
            <span class="history-cals">${totalCals.toLocaleString()} kcal</span>
          </div>
          <div class="history-macros">
            <span class="history-macro-item">
              <span class="history-macro-dot" style="background:var(--protein)"></span>
              P: ${Math.round(totalP)}g
            </span>
            <span class="history-macro-item">
              <span class="history-macro-dot" style="background:var(--carbs)"></span>
              C: ${Math.round(totalC)}g
            </span>
            <span class="history-macro-item">
              <span class="history-macro-dot" style="background:var(--fat)"></span>
              F: ${Math.round(totalF)}g
            </span>
          </div>
        </div>
      `;
      })
      .join('');

    // Click on history card to navigate to that day
    historyList.querySelectorAll('.history-day-card').forEach((card) => {
      card.addEventListener('click', () => {
        currentDate = card.dataset.date;
        switchView('dashboard');
      });
    });
  }

  // ─── Bar Chart ───
  function renderBarChart(allEntries) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }

    const maxGoal = settings.calorieGoal;
    const values = days.map((date) => {
      const dayEntries = allEntries.filter((e) => e.date === date);
      return dayEntries.reduce((s, e) => s + (e.calories || 0), 0);
    });
    const maxVal = Math.max(...values, maxGoal) || 1;

    barChart.innerHTML = days
      .map((date, i) => {
        const val = values[i];
        const heightPct = (val / maxVal) * 100;
        const isOver = val > maxGoal;
        const isToday = date === getTodayStr();

        return `
        <div class="bar-col">
          <span class="bar-value">${val > 0 ? val : ''}</span>
          <div class="bar-fill-wrapper">
            <div class="bar-fill ${isOver ? 'over' : ''}" style="height:${heightPct}%;${isToday ? 'box-shadow: 0 0 12px var(--accent-glow);' : ''}"></div>
          </div>
          <span class="bar-day">${getDayName(date)}</span>
        </div>
      `;
      })
      .join('');
  }

  // ─── Settings ───
  function populateSettings() {
    settingGoal.value = settings.calorieGoal;
    settingProtein.value = settings.proteinGoal;
    settingCarbs.value = settings.carbsGoal;
    settingFat.value = settings.fatGoal;
  }

  function handleSaveSettings() {
    const newSettings = {
      calorieGoal: parseInt(settingGoal.value) || DEFAULT_SETTINGS.calorieGoal,
      proteinGoal: parseInt(settingProtein.value) || DEFAULT_SETTINGS.proteinGoal,
      carbsGoal: parseInt(settingCarbs.value) || DEFAULT_SETTINGS.carbsGoal,
      fatGoal: parseInt(settingFat.value) || DEFAULT_SETTINGS.fatGoal,
    };
    saveSettings(newSettings);
    showToast('Settings saved!', 'success');
  }

  function handleClearData() {
    showModal(
      'Clear All Data',
      'This will permanently delete all your meals and settings. Are you sure?',
      () => {
        localStorage.removeItem(STORAGE_KEYS.entries);
        localStorage.removeItem(STORAGE_KEYS.settings);
        localStorage.removeItem(STORAGE_KEYS.streak);
        settings = { ...DEFAULT_SETTINGS };
        currentDate = getTodayStr();
        populateSettings();
        refreshDashboard();
        updateStreak();
        showToast('All data cleared', 'success');
      }
    );
  }

  // ─── Streak ───
  function updateStreak() {
    const allEntries = loadEntries();
    let streak = 0;
    const today = new Date();

    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const has = allEntries.some((e) => e.date === dateStr);

      if (has) {
        streak++;
      } else {
        // Allow today to not break the streak if we haven't logged yet
        if (i === 0) continue;
        break;
      }
    }

    streakCount.textContent = streak;

    // Add animation on streak
    if (streak > 0) {
      const badge = $('#streak-badge');
      badge.style.borderColor = 'rgba(253, 203, 110, 0.3)';
      badge.style.background = 'rgba(253, 203, 110, 0.12)';
    }
  }

  // ─── Mobile Sidebar ───
  function toggleMobileSidebar() {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('show');
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
  }

  // ─── Modal ───
  let modalCallback = null;

  function showModal(title, msg, onConfirm) {
    modalTitle.textContent = title;
    modalMsg.textContent = msg;
    modalCallback = onConfirm;
    modalOverlay.classList.add('show');
  }

  function closeModal() {
    modalOverlay.classList.remove('show');
    modalCallback = null;
  }

  modalConfirm.addEventListener('click', () => {
    if (modalCallback) modalCallback();
    closeModal();
  });

  // ─── Toast ───
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✓' : '⚠'}</span>
      <span>${escapeHtml(message)}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3000);
  }

  // ─── Helpers ───
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function escapeAttr(str) {
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ─── Boot ───
  init();
})();
