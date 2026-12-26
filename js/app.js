/**
 * app.js — EduKatalog ilovasi
 * Loyiha: Abdushukurova Ruxshona / "Web dasturlashga kirish"
 * Barcha ma'lumotlar js/ajax.js orqali data/catalog.json dan yuklanadi.
 */

(function (window, document) {
  'use strict';

  const $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  const $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  const el = {
    pageLoader: $('#page-loader'),
    header: $('#site-header'),
    navToggle: $('#nav-toggle'),
    mainNav: $('#main-nav'),
    navLinks: $$('.main-nav .nav-link'),

    fontDecrease: $('#font-decrease'),
    fontIncrease: $('#font-increase'),
    fontReset: $('#font-reset'),

    dashboardLivePill: $('#dashboard-live-pill'),
    btnRefreshDashboard: $('#btn-refresh-dashboard'),
    kpiOnline: $('#kpi-online'),
    kpiStudyHours: $('#kpi-study-hours'),
    kpiLogins: $('#kpi-logins'),
    kpiSubjects: $('#kpi-subjects'),
    onlineBadge: $('#online-badge'),
    liveUsersList: $('#live-users-list'),
    studyBars: $('#study-bars'),
    activityLog: $('#activity-log'),
    logFilterBtns: $$('[data-log-filter]'),
    presenceBtns: $$('[data-presence]'),
    dashUpdated: $('#dash-updated'),
    dashboardFeedback: $('#dashboard-feedback'),

    statMaterials: $('#stat-materials'),
    statSubjects: $('#stat-subjects'),
    statApproved: $('#stat-approved'),
    statTotalMaterials: $('#stat-total-materials'),
    statPending: $('#stat-pending'),
    statDownloads: $('#stat-downloads'),
    statFiles: $('#stat-files'),

    searchInput: $('#search-input'),
    filterSubject: $('#filter-subject'),
    filterStatus: $('#filter-status'),
    sortSelect: $('#sort-select'),
    btnResetFilters: $('#btn-reset-filters'),
    btnEmptyReset: $('#btn-empty-reset'),
    resultsCount: $('#results-count'),
    activeFilters: $('#active-filters'),
    materialsGrid: $('#materials-grid'),
    materialsEmpty: $('#materials-empty'),

    subjectsGrid: $('#subjects-grid'),
    fileFilterBtns: $$('[data-file-filter]'),
    submissionsList: $('#submissions-list'),
    roleSelect: $('#role-select'),
    roleNote: $('#role-note'),
    decisionsList: $('#decisions-list'),

    contactForm: $('#contact-form'),
    contactSubmit: $('#contact-submit'),
    contactFeedback: $('#form-feedback'),
    charCount: $('#char-count'),

    addModal: $('#add-modal'),
    btnOpenAdd: $('#btn-open-add'),
    modalClose: $('#modal-close'),
    modalCancel: $('#modal-cancel'),
    modalBackdrop: $('#modal-backdrop'),
    addForm: $('#add-form'),
    addSubject: $('#add-subject'),
    addSubmit: $('#add-submit'),
    addFeedback: $('#add-feedback'),

    detailModal: $('#detail-modal'),
    detailClose: $('#detail-close'),
    detailBackdrop: $('#detail-backdrop'),
    detailTitle: $('#detail-title'),
    detailBody: $('#detail-body'),

    toastWrap: $('#toast-wrap')
  };

  const state = {
    data: null,
    loadError: false,
    filters: {
      search: '',
      subject: 'all',
      status: 'all',
      sort: 'newest',
      fileKind: 'all',
      role: 'student',
      logFilter: 'all'
    },
    fontScale: 1,
    dashboard: null,
    timers: {
      filter: null,
      toast: null,
      live: null
    }
  };

  const FONT_MIN = 0.85;
  const FONT_MAX = 1.4;
  const FONT_STEP = 0.1;
  const FONT_STORAGE_KEY = 'edukatalog-font-scale';

  const STATUS_CLASS = {
    'Tasdiqlangan': 'status-approved',
    'Kutilmoqda': 'status-pending',
    'Rad etilgan': 'status-rejected'
  };

  const STATUS_COLOR = {
    'Tasdiqlangan': '#1f8a5b',
    'Kutilmoqda': '#d9862a',
    'Rad etilgan': '#c44b4b'
  };

  const ROLE_HINTS = {
    student: 'Talaba rejimida qarorlarni faqat ko‘rish mumkin.',
    moderator: 'Moderator rejimi: qarorni tasdiqlash yoki rad etish mumkin.',
    admin: 'Administrator rejimi: barcha qarorlar ustidan to‘liq boshqaruv.'
  };

  /* ---------- Yordamchi funksiyalar ---------- */

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function debounce(fn, delay) {
    return function () {
      const self = this;
      const args = arguments;
      clearTimeout(state.timers.filter);
      state.timers.filter = setTimeout(function () {
        fn.apply(self, args);
      }, delay);
    };
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return parts[2] + '.' + parts[1] + '.' + parts[0];
  }

  function getSubject(id) {
    if (!state.data || !state.data.subjects) return null;
    for (let i = 0; i < state.data.subjects.length; i++) {
      if (state.data.subjects[i].id === id) return state.data.subjects[i];
    }
    return null;
  }

  function statusBadge(status) {
    const cls = STATUS_CLASS[status] || 'status-pending';
    return '<span class="status ' + cls + '">' + escapeHtml(status || 'Kutilmoqda') + '</span>';
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }

  function showToast(message, type) {
    const kind = type || 'info';
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + kind;

    const icons = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v5m0 3h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5m0-8h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    };

    toast.innerHTML =
      '<span class="toast-icon">' + (icons[kind] || icons.info) + '</span>' +
      '<span class="toast-text">' + escapeHtml(message) + '</span>' +
      '<button type="button" class="toast-close" aria-label="Yopish">&times;</button>';

    el.toastWrap.appendChild(toast);

    function removeToast() {
      if (!toast.parentNode) return;
      toast.classList.add('is-leaving');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }

    $('.toast-close', toast).addEventListener('click', removeToast);
    setTimeout(removeToast, 4500);
  }

  function setFeedback(node, message, type) {
    if (!node) return;
    node.className = 'form-feedback';
    if (!message) {
      node.textContent = '';
      return;
    }
    node.textContent = message;
    node.classList.add('is-visible');
    node.classList.add(type === 'success' ? 'is-success' : type === 'error' ? 'is-error' : 'is-info');
  }

  function setFieldError(inputId, errorId, message) {
    const input = $('#' + inputId);
    const error = $('#' + errorId);
    if (input) input.classList.toggle('has-error', Boolean(message));
    if (error) error.textContent = message || '';
  }

  function setButtonLoading(button, loading, label) {
    if (!button) return;
    button.classList.toggle('is-loading', loading);
    button.disabled = loading;
    const text = $('.btn-text', button);
    if (text && label) text.textContent = label;
  }

  /* ---------- Modallar ---------- */

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    const focusable = $('input, select, textarea, button', modal);
    if (focusable) {
      setTimeout(function () { focusable.focus(); }, 100);
    }
  }

  function closeModal(modal) {
    if (!modal) return;
    // Fokus modal ichida qolgan bo'lsa, aria-hidden bilan ziddiyat chiqmasligi uchun chiqarib olamiz
    if (modal.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!$('.modal.is-open')) {
      document.body.classList.remove('modal-open');
    }
  }

  /* ---------- Yuklanish va xato holatlari ---------- */

  function hidePageLoader() {
    el.pageLoader.classList.add('is-hidden');
    el.pageLoader.setAttribute('aria-hidden', 'true');
  }

  function showSkeletons(count) {
    const n = count || 6;
    let html = '';
    for (let i = 0; i < n; i++) {
      html +=
        '<div class="skeleton-card" aria-hidden="true">' +
          '<div class="skeleton-box skeleton-cover"></div>' +
          '<div class="skeleton-body">' +
            '<div class="skeleton-box skeleton-line w-40"></div>' +
            '<div class="skeleton-box skeleton-line w-90"></div>' +
            '<div class="skeleton-box skeleton-line w-75"></div>' +
            '<div class="skeleton-box skeleton-line w-60"></div>' +
          '</div>' +
        '</div>';
    }
    el.materialsGrid.innerHTML = html;
    el.materialsEmpty.hidden = true;
  }

  function showInlineLoading(container, text) {
    container.innerHTML =
      '<div class="inline-loading" aria-live="polite">' +
        '<span class="inline-spinner" aria-hidden="true"></span>' +
        '<span>' + escapeHtml(text || 'Ma‘lumotlar yangilanmoqda...') + '</span>' +
      '</div>';
  }

  function showLoadError(message) {
    el.materialsGrid.innerHTML =
      '<div class="error-state" style="grid-column: 1 / -1;">' +
        '<div class="empty-illustration" aria-hidden="true">' +
          '<svg width="60" height="60" viewBox="0 0 24 24" fill="none"><path d="M12 8v5m0 3h.01M10.3 3.9 2.7 17.2A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</div>' +
        '<h3 class="empty-title">Ma‘lumotlarni yuklab bo‘lmadi</h3>' +
        '<p class="empty-text">' + escapeHtml(message) + '</p>' +
        '<button type="button" class="btn btn-primary" id="btn-retry-load">Qayta urinish</button>' +
      '</div>';
    el.resultsCount.textContent = 'Xatolik yuz berdi';
    el.materialsEmpty.hidden = true;
    const retry = $('#btn-retry-load');
    if (retry) retry.addEventListener('click', loadData);
  }

  /* ---------- Ma'lumotlarni yuklash ---------- */

  function loadData() {
    state.loadError = false;
    hidePageLoader();
    showSkeletons(6);
    el.resultsCount.textContent = 'Katalog ma‘lumotlari yuklanmoqda...';
    el.activeFilters.innerHTML = '';

    if (!window.DataAPI || typeof window.DataAPI.loadCatalog !== 'function') {
      showLoadError('ajax.js fayli topilmadi yoki yuklanmadi.');
      return;
    }

    window.DataAPI.loadCatalog({ delay: 550 })
      .then(function (data) {
        state.data = data;
        renderAll();
        startLivePolling();
        showToast('Katalog ma‘lumotlari muvaffaqiyatli yuklandi.', 'success');
      })
      .catch(function (err) {
        state.loadError = true;
        showLoadError(err.message || 'Noma‘lum xatolik yuz berdi.');
        showToast('Ma‘lumotlarni yuklashda xatolik yuz berdi.', 'error');
      });
  }

  function renderAll() {
    if (!state.data) return;
    renderStats();
    populateSubjectSelects();
    renderMaterials(false);
    renderSubjects();
    renderSubmissions();
    renderDecisions();
    initDashboard();
    renderDashboard();
  }

  function renderStats() {
    const materials = state.data.materials || [];
    const subjects = state.data.subjects || [];
    const submissions = state.data.submissions || [];

    const approved = materials.filter(function (m) { return m.status === 'Tasdiqlangan'; }).length;
    const pending = materials.filter(function (m) { return m.status === 'Kutilmoqda'; }).length;
    const downloads = materials.reduce(function (sum, m) {
      return sum + (Number(m.downloads) || 0);
    }, 0);

    el.statMaterials.textContent = materials.length;
    el.statSubjects.textContent = subjects.length;
    el.statApproved.textContent = approved;
    el.statTotalMaterials.textContent = materials.length;
    el.statPending.textContent = pending;
    el.statDownloads.textContent = downloads;
    el.statFiles.textContent = submissions.length;
  }

  function populateSubjectSelects() {
    const subjects = state.data.subjects || [];
    let options = '<option value="all">Barcha fanlar</option>';
    let addOptions = '<option value="">Fanni tanlang</option>';

    subjects.forEach(function (s) {
      options += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>';
      addOptions += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>';
    });

    const currentFilter = el.filterSubject.value;
    const currentAdd = el.addSubject.value;
    el.filterSubject.innerHTML = options;
    el.addSubject.innerHTML = addOptions;
    if (currentFilter && $$('option', el.filterSubject).some(function (o) { return o.value === currentFilter; })) {
      el.filterSubject.value = currentFilter;
    }
    if (currentAdd) el.addSubject.value = currentAdd;
  }

  /* ---------- 1. Materiallar ---------- */

  function getFilteredMaterials() {
    const f = state.filters;
    const query = f.search.trim().toLowerCase();

    let list = (state.data.materials || []).filter(function (item) {
      if (f.subject !== 'all' && item.subjectId !== f.subject) return false;
      if (f.status !== 'all' && item.status !== f.status) return false;
      if (query) {
        const subject = getSubject(item.subjectId);
        const haystack = [
          item.title, item.description, item.author, item.type,
          item.fileType, subject ? subject.name : ''
        ].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    list = list.slice();
    if (f.sort === 'newest') {
      list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    } else if (f.sort === 'oldest') {
      list.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    } else if (f.sort === 'az') {
      list.sort(function (a, b) { return a.title.localeCompare(b.title, 'uz'); });
    } else if (f.sort === 'popular') {
      list.sort(function (a, b) { return (Number(b.downloads) || 0) - (Number(a.downloads) || 0); });
    }

    return list;
  }

  function renderActiveFilters() {
    const f = state.filters;
    const chips = [];

    if (f.search.trim()) {
      chips.push({ key: 'search', label: 'Qidiruv: ' + f.search.trim() });
    }
    if (f.subject !== 'all') {
      const s = getSubject(f.subject);
      chips.push({ key: 'subject', label: 'Fan: ' + (s ? s.name : f.subject) });
    }
    if (f.status !== 'all') {
      chips.push({ key: 'status', label: 'Holat: ' + f.status });
    }
    if (f.sort !== 'newest') {
      const sortLabels = {
        oldest: 'Eng eski',
        az: 'Nomi (A-Z)',
        popular: 'Eng ko‘p yuklangan'
      };
      chips.push({ key: 'sort', label: 'Saralash: ' + (sortLabels[f.sort] || f.sort) });
    }

    el.activeFilters.innerHTML = chips.map(function (chip) {
      return '<button type="button" class="filter-chip" data-clear="' + chip.key + '" title="Filtrni olib tashlash">' +
        escapeHtml(chip.label) +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '</button>';
    }).join('');
  }

  function buildMaterialCard(item, index) {
    const subject = getSubject(item.subjectId);
    const subjectName = subject ? subject.name : 'Umumiy';
    const subjectColor = subject ? subject.color : '#1f6f5c';
    const rawCover = item.cover || 'images/cover-web.svg';
    const cover = rawCover.replace(/^(\.\/|\/|\.\.\/)+/, '');
    const delay = Math.min(index * 45, 360);

    return '' +
      '<article class="material-card" style="animation-delay:' + delay + 'ms" data-material-id="' + escapeHtml(item.id) + '">' +
        '<div class="card-cover" data-open="' + escapeHtml(item.id) + '" role="button" tabindex="0" aria-label="' + escapeHtml(item.title) + ' tafsilotlarini ochish">' +
          '<img src="' + escapeHtml(cover) + '" alt="' + escapeHtml(item.title) + ' muqovasi" loading="lazy">' +
          '<div class="card-badges">' +
            '<span class="badge badge-type">' + escapeHtml(item.type) + '</span>' +
            (item.featured ? '<span class="badge badge-featured">Tavsiya etilgan</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-subject"><span class="subject-dot" style="background:' + escapeHtml(subjectColor) + '"></span>' + escapeHtml(subjectName) + '</div>' +
          '<h3 class="card-title" data-open="' + escapeHtml(item.id) + '" tabindex="0">' + escapeHtml(item.title) + '</h3>' +
          '<p class="card-desc">' + escapeHtml(item.description) + '</p>' +
          statusBadge(item.status) +
        '</div>' +
        '<div class="card-meta">' +
          '<span class="card-meta-item">' +
            '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3h7l4 4v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6"/></svg>' +
            escapeHtml(item.fileType || 'PDF') + ' &middot; ' + escapeHtml(item.size || '—') +
          '</span>' +
          '<span class="card-meta-item">' +
            '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.6"/></svg>' +
            formatDate(item.date) +
          '</span>' +
        '</div>' +
        '<div class="card-footer">' +
          '<span class="card-action-muted" style="font-size:12px;font-weight:600">' + escapeHtml(item.author) + '</span>' +
          '<button type="button" class="card-action" data-open="' + escapeHtml(item.id) + '">' +
            '<span>Batafsil</span>' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
        '</div>' +
      '</article>';
  }

  function renderMaterials(withLoading) {
    if (!state.data) return;

    function paint() {
      const list = getFilteredMaterials();
      const total = (state.data.materials || []).length;

      el.resultsCount.textContent = list.length === total
        ? 'Jami ' + total + ' ta material ko‘rsatilmoqda'
        : list.length + ' ta material topildi (' + total + ' tadan)';

      renderActiveFilters();

      if (!list.length) {
        el.materialsGrid.innerHTML = '';
        el.materialsEmpty.hidden = false;
        return;
      }

      el.materialsEmpty.hidden = true;
      el.materialsGrid.innerHTML = list.map(buildMaterialCard).join('');
    }

    if (withLoading) {
      showSkeletons(3);
      el.resultsCount.textContent = 'Qidiruv va filtrlash bajarilmoqda...';
      el.activeFilters.innerHTML = '';
      clearTimeout(state.timers.filter);
      state.timers.filter = setTimeout(paint, 260);
    } else {
      paint();
    }
  }

  function resetFilters() {
    state.filters.search = '';
    state.filters.subject = 'all';
    state.filters.status = 'all';
    state.filters.sort = 'newest';
    el.searchInput.value = '';
    el.filterSubject.value = 'all';
    el.filterStatus.value = 'all';
    el.sortSelect.value = 'newest';
    renderMaterials(true);
  }

  /* ---------- 2. Fanlar ---------- */

  function renderSubjects() {
    const subjects = state.data.subjects || [];
    const materials = state.data.materials || [];

    el.subjectsGrid.innerHTML = subjects.map(function (subject, index) {
      const count = materials.filter(function (m) { return m.subjectId === subject.id; }).length;
      return '' +
        '<button type="button" class="subject-card" data-subject-select="' + escapeHtml(subject.id) + '" style="--subject-color:' + escapeHtml(subject.color) + ';animation-delay:' + (index * 60) + 'ms">' +
          '<div class="subject-top">' +
            '<span class="subject-code">' + escapeHtml(subject.code) + '</span>' +
            '<span class="subject-count">' +
              '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" stroke="currentColor" stroke-width="1.6"/></svg>' +
              count + ' ta material' +
            '</span>' +
          '</div>' +
          '<h3 class="subject-name">' + escapeHtml(subject.name) + '</h3>' +
          '<p class="subject-desc">' + escapeHtml(subject.description) + '</p>' +
          '<div class="subject-info">' +
            '<div class="subject-info-item">' +
              '<span class="subject-info-label">O‘qituvchi</span>' +
              '<span class="subject-info-value">' + escapeHtml(subject.teacher) + '</span>' +
            '</div>' +
            '<div class="subject-info-item">' +
              '<span class="subject-info-label">Soat / Kredit</span>' +
              '<span class="subject-info-value">' + subject.hours + ' soat &middot; ' + subject.credits + ' kredit</span>' +
            '</div>' +
          '</div>' +
          '<span class="subject-cta">' +
            '<span>Shu fan materiallarini ko‘rish</span>' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</span>' +
        '</button>';
    }).join('');
  }

  function selectSubject(subjectId) {
    state.filters.subject = subjectId;
    el.filterSubject.value = subjectId;
    const section = $('#materiallar');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
    renderMaterials(true);
    const subject = getSubject(subjectId);
    showToast(subject ? '«' + subject.name + '» faniga filtr qo‘yildi.' : 'Fan filtri o‘zgartirildi.', 'info');
  }

  /* ---------- 3. Topshirilgan fayllar ---------- */

  function fileIcon(kind, format) {
    const icons = {
      document: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.6"/><path d="M14 3v4h4M8 12h8M8 16h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      image: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="2" stroke="currentColor" stroke-width="1.6"/><path d="m4 18 5-5 3 3 3-4 5 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      video: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="13" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="m16 10 5-3v10l-5-3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    };
    return icons[kind] || icons.document;
  }

  function renderSubmissions() {
    const kind = state.filters.fileKind;
    let list = state.data.submissions || [];
    if (kind !== 'all') {
      list = list.filter(function (item) { return item.kind === kind; });
    }

    const kindLabels = { document: 'Hujjat', image: 'Rasm', video: 'Video' };

    if (!list.length) {
      showInlineLoading(el.submissionsList, 'Bu turdagi fayllar hali topshirilmagan.');
      return;
    }

    el.submissionsList.innerHTML = list.map(function (item, index) {
      const subject = getSubject(item.subjectId);
      return '' +
        '<article class="file-card" style="animation-delay:' + Math.min(index * 50, 300) + 'ms">' +
          '<div class="file-icon file-icon-' + escapeHtml(item.kind || 'document') + '">' +
            fileIcon(item.kind, item.format) +
            '<span>' + escapeHtml(item.format) + '</span>' +
          '</div>' +
          '<div class="file-body">' +
            '<h3 class="file-title">' + escapeHtml(item.materialTitle) + '</h3>' +
            '<p class="file-name">' + escapeHtml(item.fileName) + '</p>' +
            '<div class="file-chips">' +
              '<span class="file-chip file-chip-accent">' + escapeHtml(kindLabels[item.kind] || 'Fayl') + '</span>' +
              '<span class="file-chip">' + escapeHtml(item.format) + '</span>' +
              '<span class="file-chip">' + escapeHtml(item.size) + '</span>' +
              (subject ? '<span class="file-chip">' + escapeHtml(subject.name) + '</span>' : '') +
            '</div>' +
            '<p class="file-note">' + escapeHtml(item.note) + '</p>' +
            '<div class="file-foot">' +
              '<span class="file-student">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" stroke-width="1.6"/><path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" stroke-width="1.6"/></svg>' +
                escapeHtml(item.student) + ' &middot; ' + escapeHtml(item.submittedAt) +
              '</span>' +
              '<button type="button" class="file-demo-btn" data-file-demo="' + escapeHtml(item.fileName) + '">' +
                'Namunani ko‘rish' +
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</article>';
    }).join('');
  }

  /* ---------- 4. Tekshirish qarorlari ---------- */

  function canDecide() {
    return state.filters.role === 'moderator' || state.filters.role === 'admin';
  }

  function renderDecisions() {
    const decisions = state.data.decisions || [];
    const editable = canDecide();

    el.roleNote.textContent = ROLE_HINTS[state.filters.role] || ROLE_HINTS.student;

    el.decisionsList.innerHTML = decisions.map(function (decision, index) {
      const color = STATUS_COLOR[decision.status] || '#d9862a';
      const actionsHtml = editable
        ? '<button type="button" class="action-btn action-approve" data-decision-act="Tasdiqlangan" data-decision-id="' + escapeHtml(decision.id) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '<span>Tasdiqlash</span>' +
          '</button>' +
          '<button type="button" class="action-btn action-reject" data-decision-act="Rad etilgan" data-decision-id="' + escapeHtml(decision.id) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '<span>Rad etish</span>' +
          '</button>'
        : '<span class="role-locked">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.6"/></svg>' +
            'Faqat ko‘rish rejimi' +
          '</span>';

      return '' +
        '<article class="decision-card" style="--decision-color:' + escapeHtml(color) + ';animation-delay:' + Math.min(index * 55, 300) + 'ms" data-decision-id="' + escapeHtml(decision.id) + '">' +
          '<div class="decision-head">' +
            '<div>' +
              '<p class="decision-material">' + escapeHtml(decision.materialTitle) + '</p>' +
              '<h3 class="decision-title">Tekshirish qarori #' + escapeHtml(decision.id.replace('dec-', '')) + '</h3>' +
            '</div>' +
            statusBadge(decision.status) +
          '</div>' +
          '<div class="decision-comment">' + escapeHtml(decision.comment) + '</div>' +
          '<div class="decision-meta">' +
            '<div class="decision-reviewer">' +
              '<span class="reviewer-avatar">' + escapeHtml(initials(decision.reviewer)) + '</span>' +
              '<div class="reviewer-info">' +
                '<span class="reviewer-name">' + escapeHtml(decision.reviewer) + '</span>' +
                '<span class="reviewer-role">' + escapeHtml(decision.reviewerRole) + ' &middot; ' + formatDate(decision.date) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="decision-actions">' + actionsHtml + '</div>' +
          '</div>' +
        '</article>';
    }).join('');
  }

  function handleDecisionClick(button) {
    const id = button.getAttribute('data-decision-id');
    const newStatus = button.getAttribute('data-decision-act');
    const decision = (state.data.decisions || []).find(function (d) { return d.id === id; });
    if (!decision) return;

    if (!canDecide()) {
      showToast('Qaror o‘zgartirish uchun Moderator yoki Administrator rolini tanlang.', 'error');
      return;
    }

    $$('.action-btn', button.closest('.decision-actions')).forEach(function (btn) {
      btn.disabled = true;
    });
    button.classList.add('is-loading');
    const label = $('.btn-text', button) || $('span', button);
    const oldLabel = label ? label.textContent : '';
    if (label) label.textContent = 'Saqlanmoqda...';

    window.DataAPI.updateDecision(id, newStatus)
      .then(function (res) {
        decision.status = res.status;
        const today = new Date();
        decision.date = today.getFullYear() + '-' +
          String(today.getMonth() + 1).padStart(2, '0') + '-' +
          String(today.getDate()).padStart(2, '0');
        decision.reviewerRole = state.filters.role === 'admin' ? 'Administrator' : 'Moderator';

        // Bog'liq material holatini ham yangilaymiz
        const material = (state.data.materials || []).find(function (m) {
          return m.id === decision.materialId;
        });
        if (material) material.status = res.status;

        renderDecisions();
        renderMaterials(false);
        renderStats();
        showToast('«' + decision.materialTitle + '»: ' + newStatus, 'success');
      })
      .catch(function (err) {
        $$('.action-btn', button.closest('.decision-actions')).forEach(function (btn) {
          btn.disabled = false;
        });
        button.classList.remove('is-loading');
        if (label) label.textContent = oldLabel;
        showToast(err.message || 'Qarorni saqlab bo‘lmadi.', 'error');
      });
  }

  /* ---------- Tafsilot modal ---------- */

  function openDetail(id) {
    const item = (state.data.materials || []).find(function (m) { return m.id === id; });
    if (!item) return;
    const subject = getSubject(item.subjectId);

    el.detailTitle.textContent = item.title;
    el.detailBody.innerHTML =
      '<img class="detail-cover" src="' + escapeHtml(item.cover || '../images/cover-web.svg') + '" alt="' + escapeHtml(item.title) + ' muqovasi">' +
      '<div class="detail-badges">' +
        '<span class="badge badge-type">' + escapeHtml(item.type) + '</span>' +
        statusBadge(item.status) +
      '</div>' +
      '<p class="detail-description">' + escapeHtml(item.description) + '</p>' +
      '<div class="detail-table">' +
        '<div class="detail-cell"><span class="detail-cell-label">Fan</span><span class="detail-cell-value">' + escapeHtml(subject ? subject.name : '—') + '</span></div>' +
        '<div class="detail-cell"><span class="detail-cell-label">Muallif</span><span class="detail-cell-value">' + escapeHtml(item.author) + '</span></div>' +
        '<div class="detail-cell"><span class="detail-cell-label">Fayl formati va hajmi</span><span class="detail-cell-value">' + escapeHtml(item.fileType || 'PDF') + ' &middot; ' + escapeHtml(item.size || '—') + '</span></div>' +
        '<div class="detail-cell"><span class="detail-cell-label">Qo‘shilgan sana</span><span class="detail-cell-value">' + formatDate(item.date) + '</span></div>' +
        '<div class="detail-cell"><span class="detail-cell-label">Yuklab olishlar</span><span class="detail-cell-value">' + (Number(item.downloads) || 0) + ' marta</span></div>' +
        '<div class="detail-cell"><span class="detail-cell-label">Holat</span><span class="detail-cell-value">' + escapeHtml(item.status) + '</span></div>' +
      '</div>' +
      '<div class="detail-actions">' +
        '<button type="button" class="btn btn-primary" id="detail-download">' +
          '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<span class="btn-text">Yuklab olish (namuna)</span>' +
          '<span class="btn-spinner" aria-hidden="true"></span>' +
        '</button>' +
        '<button type="button" class="btn btn-ghost" id="detail-close-btn">Yopish</button>' +
      '</div>';

    openModal(el.detailModal);

    $('#detail-close-btn').addEventListener('click', function () { closeModal(el.detailModal); });
    $('#detail-download').addEventListener('click', function () {
      const btn = this;
      setButtonLoading(btn, true, 'Tayyorlanmoqda...');
      setTimeout(function () {
        setButtonLoading(btn, false, 'Yuklab olish (namuna)');
        item.downloads = (Number(item.downloads) || 0) + 1;
        renderMaterials(false);
        showToast('«' + item.title + '» namunaviy yuklab olish rejimida ochildi.', 'success');
      }, 650);
    });
  }

  /* ---------- Yangi material qo'shish ---------- */

  function validateAddForm() {
    let valid = true;
    const title = $('#add-title').value.trim();
    const subject = $('#add-subject').value;
    const author = $('#add-author').value.trim();
    const desc = $('#add-desc').value.trim();

    setFieldError('add-title', 'err-add-title', '');
    setFieldError('add-subject', 'err-add-subject', '');
    setFieldError('add-author', 'err-add-author', '');
    setFieldError('add-desc', 'err-add-desc', '');

    if (title.length < 5) {
      setFieldError('add-title', 'err-add-title', 'Material nomi kamida 5 ta belgidan iborat bo‘lishi kerak.');
      valid = false;
    }
    if (!subject) {
      setFieldError('add-subject', 'err-add-subject', 'Iltimos, fanni tanlang.');
      valid = false;
    }
    if (author.length < 3) {
      setFieldError('add-author', 'err-add-author', 'Muallif ismini kiriting (kamida 3 ta belgi).');
      valid = false;
    }
    if (desc.length < 15) {
      setFieldError('add-desc', 'err-add-desc', 'Tavsif kamida 15 ta belgidan iborat bo‘lishi kerak.');
      valid = false;
    }

    if (!valid) {
      setFeedback(el.addFeedback, 'Iltimos, xato maydonlarni to‘g‘rilang.', 'error');
    } else {
      setFeedback(el.addFeedback, '', '');
    }
    return valid ? { title: title, subjectId: subject, author: author, description: desc } : null;
  }

  function handleAddSubmit(event) {
    event.preventDefault();
    const payload = validateAddForm();
    if (!payload) return;

    const type = $('#add-type').value;
    const fileType = $('#add-filetype').value;
    const covers = [
      '../images/cover-web.svg',
      '../images/cover-html.svg',
      '../images/cover-css.svg',
      '../images/cover-js.svg',
      '../images/cover-ajax.svg',
      '../images/cover-design.svg',
      '../images/cover-project.svg'
    ];

    const newMaterial = {
      title: payload.title,
      subjectId: payload.subjectId,
      type: type,
      author: payload.author,
      description: payload.description,
      fileType: fileType,
      size: (1 + Math.random() * 3).toFixed(1) + ' MB',
      cover: covers[state.data.materials.length % covers.length]
    };

    setButtonLoading(el.addSubmit, true, 'Saqlanmoqda...');
    setFeedback(el.addFeedback, 'Ma‘lumotlar saqlanmoqda, iltimos kuting...', 'info');

    window.DataAPI.saveMaterial(newMaterial)
      .then(function (res) {
        state.data.materials.unshift(res.material);
        renderStats();
        setButtonLoading(el.addSubmit, false, 'Saqlash');
        setFeedback(el.addFeedback, res.message + ' Yangi material ro‘yxatga qo‘shildi.', 'success');
        el.addForm.reset();
        showToast('Yangi material muvaffaqiyatli qo‘shildi.', 'success');

        setTimeout(function () {
          closeModal(el.addModal);
          state.filters.subject = 'all';
          state.filters.status = 'all';
          state.filters.search = '';
          el.filterSubject.value = 'all';
          el.filterStatus.value = 'all';
          el.searchInput.value = '';
          renderMaterials(true);
          $('#materiallar').scrollIntoView({ behavior: 'smooth' });
          setFeedback(el.addFeedback, '', '');
        }, 950);
      })
      .catch(function (err) {
        setButtonLoading(el.addSubmit, false, 'Saqlash');
        setFeedback(el.addFeedback, err.message || 'Materialni saqlab bo‘lmadi. Qayta urinib ko‘ring.', 'error');
        showToast('Materialni qo‘shishda xatolik yuz berdi.', 'error');
      });
  }

  /* ---------- Aloqa formasi ---------- */

  function validateContactForm() {
    const name = $('#contact-name').value.trim();
    const email = $('#contact-email').value.trim();
    const message = $('#contact-message').value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
    let valid = true;

    setFieldError('contact-name', 'err-name', '');
    setFieldError('contact-email', 'err-email', '');
    setFieldError('contact-message', 'err-message', '');

    if (name.length < 2) {
      setFieldError('contact-name', 'err-name', 'Ismingizni kiriting (kamida 2 ta belgi).');
      valid = false;
    }
    if (!emailPattern.test(email)) {
      setFieldError('contact-email', 'err-email', 'To‘g‘ri elektron pochta manzilini kiriting.');
      valid = false;
    }
    if (message.length < 10) {
      setFieldError('contact-message', 'err-message', 'Xabar kamida 10 ta belgidan iborat bo‘lishi kerak.');
      valid = false;
    } else if (message.length > 500) {
      setFieldError('contact-message', 'err-message', 'Xabar 500 belgidan oshmasligi kerak.');
      valid = false;
    }

    if (!valid) {
      setFeedback(el.contactFeedback, 'Iltimos, ko‘rsatilgan xatolarni tuzating.', 'error');
      return null;
    }
    setFeedback(el.contactFeedback, '', '');
    return {
      name: name,
      email: email,
      subject: $('#contact-subject').value.trim() || 'Umumiy murojaat',
      message: message
    };
  }

  function handleContactSubmit(event) {
    event.preventDefault();
    const payload = validateContactForm();
    if (!payload) return;

    setButtonLoading(el.contactSubmit, true, 'Yuborilmoqda...');
    setFeedback(el.contactFeedback, 'Xabaringiz yuborilmoqda, iltimos kuting...', 'info');

    window.DataAPI.submitContact(payload)
      .then(function (res) {
        setButtonLoading(el.contactSubmit, false, 'Xabarni yuborish');
        setFeedback(el.contactFeedback, res.message, 'success');
        el.contactForm.reset();
        el.charCount.textContent = '0 / 500';
        showToast(res.message, 'success');
      })
      .catch(function (err) {
        setButtonLoading(el.contactSubmit, false, 'Xabarni yuborish');
        setFeedback(el.contactFeedback, err.message || 'Xabarni yuborib bo‘lmadi. Qayta urinib ko‘ring.', 'error');
        showToast('Xabar yuborishda xatolik yuz berdi.', 'error');
      });
  }

  /* ---------- Hodisalarni bog'lash ---------- */

  function bindEvents() {
    // Mobil menyu
    el.navToggle.addEventListener('click', function () {
      const open = el.mainNav.classList.toggle('is-open');
      el.navToggle.setAttribute('aria-expanded', String(open));
      el.navToggle.setAttribute('aria-label', open ? 'Menyuni yopish' : 'Menyuni ochish');
    });

    el.navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        el.mainNav.classList.remove('is-open');
        el.navToggle.setAttribute('aria-expanded', 'false');
      });
    });

    // Header soyasi
    window.addEventListener('scroll', function () {
      el.header.classList.toggle('is-scrolled', window.scrollY > 12);
    }, { passive: true });

    // Faol nav havolasini belgilash
    if ('IntersectionObserver' in window) {
      const sections = ['bosh-sahifa', 'dashboard', 'materiallar', 'fanlar', 'topshirilgan', 'qarorlar', 'aloqa']
        .map(function (id) { return document.getElementById(id); })
        .filter(Boolean);

      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          el.navLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
          });
        });
      }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });

      sections.forEach(function (s) { observer.observe(s); });
    }

    // Qidiruv va filtrlar
    el.searchInput.addEventListener('input', debounce(function () {
      if (!state.data) return;
      state.filters.search = el.searchInput.value;
      renderMaterials(true);
    }, 300));

    el.filterSubject.addEventListener('change', function () {
      if (!state.data) return;
      state.filters.subject = el.filterSubject.value;
      renderMaterials(true);
    });

    el.filterStatus.addEventListener('change', function () {
      if (!state.data) return;
      state.filters.status = el.filterStatus.value;
      renderMaterials(true);
    });

    el.sortSelect.addEventListener('change', function () {
      if (!state.data) return;
      state.filters.sort = el.sortSelect.value;
      renderMaterials(true);
    });

    el.btnResetFilters.addEventListener('click', resetFilters);
    if (el.btnEmptyReset) el.btnEmptyReset.addEventListener('click', resetFilters);

    el.activeFilters.addEventListener('click', function (event) {
      const chip = event.target.closest('[data-clear]');
      if (!chip) return;
      const key = chip.getAttribute('data-clear');
      if (key === 'search') {
        state.filters.search = '';
        el.searchInput.value = '';
      } else if (key === 'subject') {
        state.filters.subject = 'all';
        el.filterSubject.value = 'all';
      } else if (key === 'status') {
        state.filters.status = 'all';
        el.filterStatus.value = 'all';
      } else if (key === 'sort') {
        state.filters.sort = 'newest';
        el.sortSelect.value = 'newest';
      }
      renderMaterials(true);
    });

    // Fanlar bo'yicha tezkor filtr
    el.subjectsGrid.addEventListener('click', function (event) {
      const card = event.target.closest('[data-subject-select]');
      if (!card || !state.data) return;
      selectSubject(card.getAttribute('data-subject-select'));
    });

    // Fayl turi filtri
    el.fileFilterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!state.data) return;
        el.fileFilterBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.filters.fileKind = btn.getAttribute('data-file-filter');
        showInlineLoading(el.submissionsList, 'Fayllar filtrlanmoqda...');
        setTimeout(renderSubmissions, 240);
      });
    });

    // Fayl demo tugmasi
    el.submissionsList.addEventListener('click', function (event) {
      const btn = event.target.closest('[data-file-demo]');
      if (!btn) return;
      showToast('Namunaviy fayl: ' + btn.getAttribute('data-file-demo') + ' (demo rejim)', 'info');
    });

    // Rol tanlash
    el.roleSelect.addEventListener('change', function () {
      if (!state.data) return;
      state.filters.role = el.roleSelect.value;
      showInlineLoading(el.decisionsList, 'Rollar yangilanmoqda...');
      setTimeout(renderDecisions, 200);
      showToast('Rol o‘zgartirildi: ' + el.roleSelect.options[el.roleSelect.selectedIndex].text, 'info');
    });

    // Qaror tugmalari
    el.decisionsList.addEventListener('click', function (event) {
      const btn = event.target.closest('[data-decision-act]');
      if (!btn || !state.data) return;
      handleDecisionClick(btn);
    });

    // Material kartochkalari (ochish)
    el.materialsGrid.addEventListener('click', function (event) {
      const trigger = event.target.closest('[data-open]');
      if (!trigger || !state.data) return;
      openDetail(trigger.getAttribute('data-open'));
    });

    el.materialsGrid.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const trigger = event.target.closest('[data-open]');
      if (!trigger) return;
      event.preventDefault();
      openDetail(trigger.getAttribute('data-open'));
    });

    // Modallar
    el.btnOpenAdd.addEventListener('click', function () {
      setFeedback(el.addFeedback, '', '');
      openModal(el.addModal);
    });

    [el.modalClose, el.modalCancel, el.modalBackdrop].forEach(function (node) {
      if (node) node.addEventListener('click', function () { closeModal(el.addModal); });
    });

    [el.detailClose, el.detailBackdrop].forEach(function (node) {
      if (node) node.addEventListener('click', function () { closeModal(el.detailModal); });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeModal(el.addModal);
        closeModal(el.detailModal);
        el.mainNav.classList.remove('is-open');
        el.navToggle.setAttribute('aria-expanded', 'false');
      }
      if (event.key === '/' && !$('.modal.is-open')) {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          event.preventDefault();
          el.searchInput.focus();
          $('#materiallar').scrollIntoView({ behavior: 'smooth' });
        }
      }
    });

    // Formalar
    el.addForm.addEventListener('submit', function (event) {
      if (!state.data) {
        showToast('Katalog ma‘lumotlari hali yuklanmadi.', 'error');
        return;
      }
      handleAddSubmit(event);
    });

    el.contactForm.addEventListener('submit', handleContactSubmit);

    const messageInput = $('#contact-message');
    if (messageInput) {
      messageInput.addEventListener('input', function () {
        el.charCount.textContent = this.value.length + ' / 500';
      });
    }
  }

  /* ---------- Ishga tushirish ---------- */

  function init() {
    initFontScale();
    bindEvents();
    bindDashboardAndFontEvents();
    loadData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ---------- Foydalanuvchi shrift boshqaruvi ---------- */

  function applyFontScale(scale, persist) {
    const clamped = Math.round(Math.min(FONT_MAX, Math.max(FONT_MIN, scale)) * 100) / 100;
    state.fontScale = clamped;
    document.documentElement.style.setProperty('--font-scale', String(clamped));

    const percent = Math.round(clamped * 100) + '%';
    if (el.fontReset) el.fontReset.textContent = percent;
    if (el.fontDecrease) el.fontDecrease.disabled = clamped <= FONT_MIN;
    if (el.fontIncrease) el.fontIncrease.disabled = clamped >= FONT_MAX;

    if (persist) {
      try { window.localStorage.setItem(FONT_STORAGE_KEY, String(clamped)); } catch (e) {}
    }
  }

  function initFontScale() {
    let saved = 1;
    try {
      const raw = window.localStorage.getItem(FONT_STORAGE_KEY);
      if (raw !== null && !isNaN(Number(raw))) saved = Number(raw);
    } catch (e) {}
    applyFontScale(saved, false);
  }

  /* ---------- Dashboard: real vaqtdagi faollik ---------- */

  function nowTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function initDashboard() {
    const d = state.data.dashboard || {};
    state.dashboard = {
      onlineUsers: (d.activeUsers || []).map(function (u) { return Object.assign({}, u); }),
      activityLog: (d.activityLog || []).map(function (a) { return Object.assign({}, a); }),
      studyStats: (d.studyStats || []).map(function (s) { return Object.assign({}, s); }),
      todayLogins: Number(d.todayLogins) || 0,
      studyHours: Number(d.studyHours) || 0,
      updatedAt: nowTime()
    };
  }

  function studyStatsMap() {
    const map = {};
    (state.dashboard.studyStats || []).forEach(function (s) { map[s.subjectId] = s; });
    return map;
  }

  function renderDashboardKpis() {
    const db = state.dashboard;
    if (!db) return;
    el.kpiOnline.textContent = db.onlineUsers.length;
    el.kpiStudyHours.textContent = db.studyHours;
    el.kpiLogins.textContent = db.todayLogins;
    el.kpiSubjects.textContent = (state.data.subjects || []).length;
    el.onlineBadge.textContent = db.onlineUsers.length + ' ta';
    el.dashUpdated.textContent = 'Yangilandi: ' + db.updatedAt;
  }

  function renderLiveUsers() {
    const users = state.dashboard.onlineUsers;
    if (!users.length) {
      el.liveUsersList.innerHTML = '<div class="inline-loading">Hozircha onlayn foydalanuvchi yo‘q.</div>';
      return;
    }

    el.liveUsersList.innerHTML = users.map(function (user, index) {
      const subject = getSubject(user.subjectId);
      return '' +
        '<div class="live-user' + (user.role === 'O‘qituvchi' || user.role === "O'qituvchi" ? ' teacher' : '') + '" style="animation-delay:' + Math.min(index * 45, 270) + 'ms">' +
          '<span class="live-avatar">' + escapeHtml(initials(user.name)) + '</span>' +
          '<div class="live-user-info">' +
            '<span class="live-user-name">' + escapeHtml(user.name) + '</span>' +
            '<span class="live-user-page">' + escapeHtml(user.page) + (subject ? ' &middot; ' + escapeHtml(subject.code) : '') + '</span>' +
          '</div>' +
          '<div class="live-user-tags">' +
            '<span class="live-role-tag">' + escapeHtml(user.role) + '</span>' +
            '<span class="live-status-tag">Faol</span>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function renderStudyBars() {
    const stats = state.dashboard.studyStats;
    const totalViews = stats.reduce(function (sum, s) { return sum + (Number(s.views) || 0); }, 0) || 1;
    const maxLearners = Math.max.apply(null, stats.map(function (s) { return Number(s.learners) || 0; }).concat([1]));

    const sorted = stats.slice().sort(function (a, b) {
      return (Number(b.learners) || 0) - (Number(a.learners) || 0);
    });

    el.studyBars.innerHTML = sorted.map(function (item, index) {
      const subject = getSubject(item.subjectId);
      const name = subject ? subject.name : item.subjectId;
      const color = subject ? subject.color : '#1f6f5c';
      const percent = Math.round(((Number(item.learners) || 0) / maxLearners) * 100);
      const share = Math.round(((Number(item.views) || 0) / totalViews) * 100);

      return '' +
        '<div class="study-row" style="animation-delay:' + (index * 55) + 'ms">' +
          '<div class="study-row-top">' +
            '<span class="study-name">' + escapeHtml(name) + '</span>' +
            '<span class="study-metric"><strong>' + item.learners + '</strong> talaba &middot; ' + item.views + ' ko‘rish</span>' +
          '</div>' +
          '<div class="study-track"><div class="study-fill" style="width:' + percent + '%;background:' + escapeHtml(color) + '"></div></div>' +
          '<div class="study-row-bottom"><span>' + escapeHtml(subject ? subject.code : '') + '</span><span>Jami ko‘rishlarning ' + share + '% i</span></div>' +
        '</div>';
    }).join('');
  }

  function renderActivityLog() {
    const filter = state.filters.logFilter;
    const items = state.dashboard.activityLog.filter(function (item) {
      return filter === 'all' || item.action === filter;
    });

    if (!items.length) {
      el.activityLog.innerHTML = '<div class="inline-loading">Bu turdagi hodisalar hali yo‘q.</div>';
      return;
    }

    el.activityLog.innerHTML = items.map(function (item, index) {
      const isLogin = item.action === 'Kirdi';
      return '' +
        '<div class="log-item" style="animation-delay:' + Math.min(index * 35, 245) + 'ms">' +
          '<span class="log-icon ' + (isLogin ? 'login' : 'logout') + '" aria-hidden="true">' +
            (isLogin
              ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l4 4-4 4M14 12H4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
              : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>') +
          '</span>' +
          '<div class="log-body">' +
            '<div class="log-user">' + escapeHtml(item.user) + '</div>' +
            '<div class="log-detail">' + escapeHtml(item.role) + ' &middot; ' + escapeHtml(item.detail) + '</div>' +
          '</div>' +
          '<div class="log-meta">' +
            '<span class="log-action ' + (isLogin ? 'login' : 'logout') + '">' + escapeHtml(item.action) + '</span>' +
            '<span class="log-time">' + escapeHtml(item.time) + '</span>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function renderDashboardFeedback(text, isError) {
    el.dashboardFeedback.textContent = text || '';
    el.dashboardFeedback.style.background = isError ? '#fff7ed' : '#e8f5ef';
    el.dashboardFeedback.style.color = isError ? '#b45309' : '#1f6f5c';
    el.dashboardFeedback.style.borderColor = isError ? '#fed7aa' : '#bfe5d4';
  }

  function renderDashboard() {
    if (!state.data || !state.dashboard) return;
    setButtonLoading(el.btnRefreshDashboard, false, 'Yangilash');
    renderDashboardKpis();
    renderLiveUsers();
    renderStudyBars();
    renderActivityLog();
  }

  function refreshLiveData(showLoading) {
    if (!state.data || !state.dashboard) return;
    if (showLoading) {
      setButtonLoading(el.btnRefreshDashboard, true, 'Yangilanmoqda...');
      renderDashboardFeedback('Jonli ma‘lumotlar yangilanmoqda...', false);
    }

    window.DataAPI.loadLiveSnapshot(studyStatsMap())
      .then(function (snapshot) {
        const db = state.dashboard;
        db.updatedAt = snapshot.updatedAt;
        db.todayLogins += 1;
        db.studyHours += Math.floor(Math.random() * 3);

        const newOnline = Math.max(1, Math.min(12, db.onlineUsers.length + snapshot.onlineDelta));
        const students = ['N. Qodirova', 'J. Mahmudov', 'M. Sobirova', 'B. Hamidov', 'A. Yusupov', 'Z. Karimova', 'S. Tursunov'];
        const subjects = state.data.subjects || [];
        while (db.onlineUsers.length < newOnline) {
          const name = students[Math.floor(Math.random() * students.length)];
          const subject = subjects[Math.floor(Math.random() * subjects.length)];
          db.onlineUsers.push({
            id: 'live-' + Date.now() + '-' + db.onlineUsers.length,
            name: name,
            role: name === 'S. Tursunov' ? "O'qituvchi" : 'Talaba',
            subjectId: subject ? subject.id : 'subj-1',
            page: 'Materiallarni ko‘rish'
          });
        }
        while (db.onlineUsers.length > newOnline) {
          db.onlineUsers.pop();
        }

        // O'rganish statistikasini jonli yangilash
        db.studyStats.forEach(function (s) {
          const upd = snapshot.studyUpdates[s.subjectId];
          if (upd) {
            s.views = upd.views;
            s.learners = upd.learners;
          }
        });

        // Yangi kirish/chiqish hodisasi
        const user = db.onlineUsers[Math.floor(Math.random() * db.onlineUsers.length)];
        if (user) {
          db.activityLog.unshift({
            id: 'live-a-' + Date.now(),
            user: user.name,
            role: user.role,
            action: snapshot.newEvent.action,
            time: snapshot.updatedAt,
            detail: snapshot.newEvent.action === 'Kirdi' ? 'Katalogga kirdi' : 'Sessiya yakunlandi'
          });
          db.activityLog = db.activityLog.slice(0, 12);
        }

        renderDashboard();
        if (showLoading) {
          renderDashboardFeedback('Jonli ma‘lumotlar ' + snapshot.updatedAt + ' da yangilandi.', false);
        }
      })
      .catch(function (err) {
        setButtonLoading(el.btnRefreshDashboard, false, 'Yangilash');
        renderDashboardFeedback(err.message || 'Jonli ma‘lumotlarni yangilab bo‘lmadi.', true);
      });
  }

  function handlePresenceClick(button) {
    const action = button.getAttribute('data-presence');
    const db = state.dashboard;
    if (!db) return;
    const selectedRole = state.filters.role === 'admin' ? 'Administrator' : state.filters.role === 'moderator' ? 'Moderator' : 'Talaba';
    const userName = selectedRole === 'Talaba' ? 'Abdushukurova Ruxshona' : selectedRole === 'Moderator' ? 'S. Tursunov' : 'Administrator';

    setButtonLoading(button, true, '...');
    window.DataAPI.logPresence(action)
      .then(function (res) {
        setButtonLoading(button, false, action === 'Kirdi' ? '+ Kirdi' : '− Chiqdi');
        db.activityLog.unshift({
          id: 'presence-' + Date.now(),
          user: userName,
          role: selectedRole,
          action: res.action,
          time: res.time,
          detail: 'Qo‘lda sessiya belgilandi'
        });
        db.todayLogins += res.action === 'Kirdi' ? 1 : 0;
        const idx = db.onlineUsers.findIndex(function (u) { return u.name === userName; });
        if (res.action === 'Kirdi' && idx === -1) {
          const subject = (state.data.subjects || [])[0];
          db.onlineUsers.push({
            id: 'me-' + Date.now(),
            name: userName,
            role: selectedRole,
            subjectId: subject ? subject.id : 'subj-1',
            page: 'Dashboard'
          });
        } else if (res.action === 'Chiqdi' && idx !== -1) {
          db.onlineUsers.splice(idx, 1);
        }
        db.updatedAt = res.time;
        renderDashboard();
        renderDashboardFeedback(userName + ': ' + res.action + ' (' + res.time + ')', false);
        showToast('Sessiya holati saqlandi: ' + res.action, 'success');
      })
      .catch(function (err) {
        setButtonLoading(button, false, action === 'Kirdi' ? '+ Kirdi' : '− Chiqdi');
        renderDashboardFeedback(err.message || 'Hodisani saqlab bo‘lmadi.', true);
      });
  }

  function startLivePolling() {
    clearInterval(state.timers.live);
    state.timers.live = setInterval(function () {
      if (document.hidden || !state.dashboard) return;
      refreshLiveData(false);
    }, 9000);
  }


  function bindDashboardAndFontEvents() {
    if (el.fontDecrease) {
      el.fontDecrease.addEventListener('click', function () {
        applyFontScale(state.fontScale - FONT_STEP, true);
      });
    }
    if (el.fontIncrease) {
      el.fontIncrease.addEventListener('click', function () {
        applyFontScale(state.fontScale + FONT_STEP, true);
      });
    }
    if (el.fontReset) {
      el.fontReset.addEventListener('click', function () {
        applyFontScale(1, true);
        showToast('Shrift o‘lchami asl holatga qaytarildi.', 'info');
      });
    }

    if (el.btnRefreshDashboard) {
      el.btnRefreshDashboard.addEventListener('click', function () {
        refreshLiveData(true);
      });
    }

    el.logFilterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        el.logFilterBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.filters.logFilter = btn.getAttribute('data-log-filter');
        if (state.dashboard) renderActivityLog();
      });
    });

    el.presenceBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!state.dashboard) return;
        handlePresenceClick(btn);
      });
    });
  }

})(window, document);
