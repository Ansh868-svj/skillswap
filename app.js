/**
 * app.js - UI Rendering & Event Handling for SkillSwap
 *
 * Strictly presentation and user interaction logic.
 * NEVER modifies balances or application state directly — all mutations go through
 * SkillSwapStore functions, followed by full view re-rendering.
 */
(function () {
  'use strict';

  const THEME_KEY = 'skillswap_theme_v1';

  // Local UI-only state (active tab, filters, active modals)
  const uiState = {
    activeView: 'marketplace',
    search: '',
    category: 'all',
    level: 'all',
    sort: 'default',
    slotModalOfferId: null,
    confirmCallback: null
  };

  // Cached DOM references
  const els = {};

  function cacheDom() {
    els.toastContainer = document.getElementById('toast-container');
    els.menuToggle = document.getElementById('menu-toggle');
    els.primaryNav = document.getElementById('primary-nav');
    els.navLinks = Array.from(document.querySelectorAll('.nav-link'));
    els.viewSections = Array.from(document.querySelectorAll('.view-section'));

    els.actingAsSelect = document.getElementById('acting-as-select');
    els.headerBalanceValue = document.getElementById('header-balance-value');
    els.themeToggleBtn = document.getElementById('theme-toggle-btn');
    els.themeToggleIcon = document.getElementById('theme-toggle-icon');
    els.resetDemoBtn = document.getElementById('reset-demo-btn');

    // Marketplace
    els.statTotalOffers = document.getElementById('stat-total-offers');
    els.statOpenSlots = document.getElementById('stat-open-slots');
    els.statMyActive = document.getElementById('stat-my-active');
    els.recommendedSection = document.getElementById('recommended-section');
    els.recommendedGrid = document.getElementById('recommended-grid');
    els.searchInput = document.getElementById('search-input');
    els.filterCategory = document.getElementById('filter-category');
    els.filterLevel = document.getElementById('filter-level');
    els.sortSelect = document.getElementById('sort-select');
    els.clearFiltersBtn = document.getElementById('clear-filters-btn');
    els.marketplaceCount = document.getElementById('marketplace-count');
    els.marketplaceGrid = document.getElementById('marketplace-grid');
    els.marketplaceEmpty = document.getElementById('marketplace-empty');
    els.leaderboardList = document.getElementById('leaderboard-list');

    // Wallet
    els.walletBalance = document.getElementById('wallet-balance');
    els.walletReconciliation = document.getElementById('wallet-reconciliation');
    els.ledgerCount = document.getElementById('ledger-count');
    els.ledgerTbody = document.getElementById('ledger-tbody');
    els.ledgerTable = document.getElementById('ledger-table');
    els.ledgerEmpty = document.getElementById('ledger-empty');
    els.exportCsvBtn = document.getElementById('export-csv-btn');

    // My Sessions
    els.sessionsSummaryPills = document.getElementById('sessions-summary-pills');
    els.sessionsList = document.getElementById('sessions-list');
    els.sessionsEmpty = document.getElementById('sessions-empty');

    // Mentor Desk
    els.createOfferForm = document.getElementById('create-offer-form');
    els.offerFormError = document.getElementById('offer-form-error');
    els.offerTitle = document.getElementById('offer-title');
    els.offerCategory = document.getElementById('offer-category');
    els.offerLevel = document.getElementById('offer-level');
    els.offerDuration = document.getElementById('offer-duration');
    els.offerCost = document.getElementById('offer-cost');
    els.slotInputsContainer = document.getElementById('slot-inputs-container');
    els.addSlotInputBtn = document.getElementById('add-slot-input-btn');
    els.myOffersCount = document.getElementById('my-offers-count');
    els.myOffersList = document.getElementById('my-offers-list');
    els.myOffersEmpty = document.getElementById('my-offers-empty');
    els.mentorBookingsCount = document.getElementById('mentor-bookings-count');
    els.mentorBookingsTbody = document.getElementById('mentor-bookings-tbody');
    els.mentorBookingsTable = document.getElementById('mentor-bookings-table');
    els.mentorBookingsEmpty = document.getElementById('mentor-bookings-empty');

    // Slot Picker Modal
    els.slotModal = document.getElementById('slot-modal');
    els.slotModalTitle = document.getElementById('slot-modal-title');
    els.slotModalSubtitle = document.getElementById('slot-modal-subtitle');
    els.slotModalMeta = document.getElementById('slot-modal-meta');
    els.slotModalError = document.getElementById('slot-modal-error');
    els.slotModalList = document.getElementById('slot-modal-list');
    els.slotModalClose = document.getElementById('slot-modal-close');
    els.slotModalCancel = document.getElementById('slot-modal-cancel');

    // Confirm Modal
    els.confirmModal = document.getElementById('confirm-modal');
    els.confirmModalTitle = document.getElementById('confirm-modal-title');
    els.confirmModalMessage = document.getElementById('confirm-modal-message');
    els.confirmModalClose = document.getElementById('confirm-modal-close');
    els.confirmModalCancel = document.getElementById('confirm-modal-cancel');
    els.confirmModalOk = document.getElementById('confirm-modal-ok');
  }

  /* ========================================================================
     Security & Formatting Helpers
     ======================================================================== */

  /**
   * Escapes user-provided strings before inserting into HTML to prevent XSS.
   */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatLocalDatetimeInputValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      'T' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function formatSignedAmount(amount) {
    if (amount > 0) return `+${amount}`;
    return `${amount}`;
  }

  /* ========================================================================
     Toasts, Theme, Navigation & Modals
     ======================================================================== */

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : 'toast-success'}`;
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => toast.remove());

    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 4500);
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    els.themeToggleIcon.textContent = isDark ? '☀' : '☾';
    const label = els.themeToggleBtn.querySelector('.theme-toggle-label');
    if (label) label.textContent = isDark ? 'Light' : 'Dark';
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(THEME_KEY) || 'light';
    } catch (_) {
      saved = 'light';
    }
    applyTheme(saved);
  }

  function switchView(viewName) {
    uiState.activeView = viewName;
    els.navLinks.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    els.viewSections.forEach((sec) => {
      sec.classList.toggle('is-active', sec.id === `view-${viewName}`);
    });
    // Close mobile menu after selecting a route
    els.primaryNav.classList.remove('is-open');
    els.menuToggle.setAttribute('aria-expanded', 'false');
  }

  function openConfirmModal({ title, message, confirmText = 'Confirm', onConfirm }) {
    els.confirmModalTitle.textContent = title;
    els.confirmModalMessage.textContent = message;
    els.confirmModalOk.textContent = confirmText;
    uiState.confirmCallback = onConfirm;
    els.confirmModal.classList.remove('hidden');
    els.confirmModalOk.focus();
  }

  function closeConfirmModal() {
    els.confirmModal.classList.add('hidden');
    uiState.confirmCallback = null;
  }

  function openSlotModal(offerId) {
    uiState.slotModalOfferId = offerId;
    els.slotModalError.classList.add('hidden');
    els.slotModalError.textContent = '';
    renderSlotModal();
    els.slotModal.classList.remove('hidden');
  }

  function closeSlotModal() {
    els.slotModal.classList.add('hidden');
    uiState.slotModalOfferId = null;
  }

  /* ========================================================================
     Renderers (Read-Only from SkillSwapStore)
     ======================================================================== */

  function renderHeader(state) {
    const currentId = state.currentMemberId;
    els.actingAsSelect.innerHTML = state.members
      .map(
        (m) =>
          `<option value="${escapeHtml(m.id)}" ${m.id === currentId ? 'selected' : ''}>${escapeHtml(
            m.name
          )}</option>`
      )
      .join('');

    const balance = SkillSwapStore.getBalance(currentId);
    els.headerBalanceValue.textContent = String(balance);
  }

  function buildOfferCardHtml(offer, state, memberMap, nowMs) {
    const mentorName = memberMap.get(offer.mentorId)?.name || 'Unknown';
    const avg = SkillSwapStore.getAverageRating(offer);
    const ratingText =
      avg !== null ? `★ ${avg} (${offer.ratings.length})` : 'No ratings yet';
    const openSlots = SkillSwapStore.getOpenSlots(offer, nowMs);
    const openCount = openSlots.length;
    const isOwnOffer = offer.mentorId === state.currentMemberId;
    const isFullyBooked = openCount === 0;

    let statusBadgeHtml = '';
    let buttonHtml = '';
    if (isOwnOffer) {
      statusBadgeHtml = '<span class="badge badge-own">Your offer</span>';
      buttonHtml =
        '<button type="button" class="btn btn-secondary btn-sm" disabled>Your offer</button>';
    } else if (isFullyBooked) {
      statusBadgeHtml = '<span class="badge badge-full">Fully Booked</span>';
      buttonHtml =
        '<button type="button" class="btn btn-secondary btn-sm" disabled>Fully Booked</button>';
    } else {
      buttonHtml = `<button type="button" class="btn btn-primary btn-sm" data-book-offer="${escapeHtml(
        offer.id
      )}">Book Slot</button>`;
    }

    return `
      <article class="offer-card">
        <div>
          <div class="offer-top-badges">
            <div class="badge-group">
              <span class="badge badge-category">${escapeHtml(offer.category)}</span>
              <span class="badge badge-level">${escapeHtml(offer.level)}</span>
            </div>
            ${statusBadgeHtml}
          </div>
          <h3 class="offer-title">${escapeHtml(offer.title)}</h3>
          <p class="offer-mentor">Mentor: <strong>${escapeHtml(mentorName)}</strong></p>
          <div class="offer-meta-row">
            <span class="offer-meta-item">⏱ ${offer.duration} min</span>
            <span class="offer-meta-item">${escapeHtml(ratingText)}</span>
            <span class="offer-meta-item">📅 ${openCount} open slot${openCount === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div class="offer-footer">
          <span class="cost-tag">${offer.cost} credit${offer.cost === 1 ? '' : 's'}</span>
          ${buttonHtml}
        </div>
      </article>
    `;
  }

  function renderMarketplace(state) {
    const nowMs = Date.now();
    const memberMap = new Map(state.members.map((m) => [m.id, m]));

    // Populate category filter dynamically so custom Mentor Desk offers appear immediately
    const categories = Array.from(new Set(state.offers.map((o) => o.category))).sort();
    const previousCat = uiState.category;
    els.filterCategory.innerHTML =
      '<option value="all">All Categories</option>' +
      categories
        .map(
          (cat) =>
            `<option value="${escapeHtml(cat)}" ${
              cat === previousCat ? 'selected' : ''
            }>${escapeHtml(cat)}</option>`
        )
        .join('');
    if (previousCat !== 'all' && !categories.includes(previousCat)) {
      uiState.category = 'all';
    }

    // Hero stats
    const totalOpenSlots = state.offers.reduce(
      (sum, o) => sum + SkillSwapStore.getOpenSlots(o, nowMs).length,
      0
    );
    const myActiveCount = state.bookings.filter(
      (b) => b.learnerId === state.currentMemberId && b.status === 'Booked'
    ).length;

    els.statTotalOffers.textContent = String(state.offers.length);
    els.statOpenSlots.textContent = String(totalOpenSlots);
    els.statMyActive.textContent = `${myActiveCount} / 3`;

    // Recommended row
    const recommended = SkillSwapStore.getRecommendedOffers(state.currentMemberId, 3);
    if (recommended.length > 0) {
      els.recommendedSection.classList.remove('hidden');
      els.recommendedGrid.innerHTML = recommended
        .map((offer) => buildOfferCardHtml(offer, state, memberMap, nowMs))
        .join('');
    } else {
      els.recommendedSection.classList.add('hidden');
      els.recommendedGrid.innerHTML = '';
    }

    // Combined search + category + level filtering
    const query = uiState.search.trim().toLowerCase();
    let filtered = state.offers.filter((offer) => {
      const mentorName = (memberMap.get(offer.mentorId)?.name || '').toLowerCase();
      const matchesSearch =
        !query ||
        offer.title.toLowerCase().includes(query) ||
        mentorName.includes(query);
      const matchesCategory =
        uiState.category === 'all' || offer.category === uiState.category;
      const matchesLevel = uiState.level === 'all' || offer.level === uiState.level;
      return matchesSearch && matchesCategory && matchesLevel;
    });

    // Sorting (works together with all active filters)
    filtered = filtered.slice().sort((a, b) => {
      if (uiState.sort === 'cost-asc') return a.cost - b.cost;
      if (uiState.sort === 'cost-desc') return b.cost - a.cost;
      if (uiState.sort === 'rating-desc') {
        const ra = SkillSwapStore.getAverageRating(a);
        const rb = SkillSwapStore.getAverageRating(b);
        if (ra === null && rb === null) return 0;
        if (ra === null) return 1;
        if (rb === null) return -1;
        return rb - ra;
      }
      if (uiState.sort === 'rating-asc') {
        const ra = SkillSwapStore.getAverageRating(a);
        const rb = SkillSwapStore.getAverageRating(b);
        if (ra === null && rb === null) return 0;
        if (ra === null) return 1;
        if (rb === null) return -1;
        return ra - rb;
      }
      // Default: soonest open slot first, fully booked at bottom
      const nextA = SkillSwapStore.getOpenSlots(a, nowMs)[0];
      const nextB = SkillSwapStore.getOpenSlots(b, nowMs)[0];
      if (!nextA && !nextB) return 0;
      if (!nextA) return 1;
      if (!nextB) return -1;
      return new Date(nextA.start).getTime() - new Date(nextB.start).getTime();
    });

    els.marketplaceCount.textContent = `Showing ${filtered.length} of ${state.offers.length} offers`;

    if (filtered.length === 0) {
      els.marketplaceGrid.innerHTML = '';
      els.marketplaceEmpty.classList.remove('hidden');
    } else {
      els.marketplaceEmpty.classList.add('hidden');
      els.marketplaceGrid.innerHTML = filtered
        .map((offer) => buildOfferCardHtml(offer, state, memberMap, nowMs))
        .join('');
    }

    // Mentor Leaderboard
    const leaderboard = SkillSwapStore.getMentorLeaderboard();
    els.leaderboardList.innerHTML = leaderboard
      .map(
        (row, idx) => `
          <div class="leaderboard-row">
            <div class="leaderboard-info">
              <span class="leaderboard-rank">#${idx + 1}</span>
              <div>
                <strong>${escapeHtml(row.name)}</strong>
                <div class="muted-text">${row.offerCount} offer${row.offerCount === 1 ? '' : 's'}</div>
              </div>
            </div>
            <div class="leaderboard-metrics">
              <div><strong>${row.completedSessions}</strong> completed</div>
              <div>${row.avgRating !== null ? `★ ${row.avgRating}` : 'No ratings'}</div>
            </div>
          </div>
        `
      )
      .join('');
  }

  function renderSlotModal() {
    const offerId = uiState.slotModalOfferId;
    if (!offerId) return;

    const state = SkillSwapStore.getState();
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) {
      closeSlotModal();
      return;
    }

    const mentorName = SkillSwapStore.getMemberById(offer.mentorId)?.name || 'Unknown';
    const nowMs = Date.now();

    els.slotModalTitle.textContent = offer.title;
    els.slotModalSubtitle.textContent = `Mentor: ${mentorName}`;
    els.slotModalMeta.innerHTML = `
      <span>Category: <strong>${escapeHtml(offer.category)}</strong></span>
      <span>Level: <strong>${escapeHtml(offer.level)}</strong></span>
      <span>Duration: <strong>${offer.duration} min</strong></span>
      <span>Cost: <strong>${offer.cost} credit${offer.cost === 1 ? '' : 's'}</strong></span>
    `;

    const sortedSlots = offer.slots
      .slice()
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    if (sortedSlots.length === 0) {
      els.slotModalList.innerHTML =
        '<div class="empty-state"><p class="empty-title">No slots listed for this offer.</p></div>';
      return;
    }

    els.slotModalList.innerHTML = sortedSlots
      .map((slot) => {
        const isTaken = slot.bookingId !== null;
        const isPast = new Date(slot.start).getTime() <= nowMs;
        const isDisabled = isTaken || isPast;
        const statusText = isTaken ? 'Taken' : isPast ? 'Past' : 'Open';
        const btnLabel = isTaken ? 'Booked' : isPast ? 'Passed' : 'Book';

        return `
          <div class="slot-picker-row ${isDisabled ? 'is-disabled' : ''}">
            <div>
              <div class="slot-picker-time">${escapeHtml(formatDateTime(slot.start))}</div>
              <div class="muted-text">${statusText} · ${offer.duration} min</div>
            </div>
            <button
              type="button"
              class="btn ${isDisabled ? 'btn-secondary' : 'btn-primary'} btn-sm"
              data-confirm-slot="${escapeHtml(slot.id)}"
              ${isDisabled ? 'disabled' : ''}
            >
              ${btnLabel}
            </button>
          </div>
        `;
      })
      .join('');
  }

  function renderWallet(state) {
    const memberId = state.currentMemberId;
    const rec = SkillSwapStore.getLedgerReconciliation(memberId);
    const ledger = SkillSwapStore.getMemberLedger(memberId);

    els.walletBalance.textContent = `${rec.balance} credit${rec.balance === 1 ? '' : 's'}`;
    const ledgerSigned = rec.ledgerTotal >= 0 ? `+${rec.ledgerTotal}` : `${rec.ledgerTotal}`;
    els.walletReconciliation.textContent = `Starting ${rec.startingCredits} + (${ledgerSigned}) = ${rec.balance}`;
    els.ledgerCount.textContent = `${ledger.length} entr${ledger.length === 1 ? 'y' : 'ies'}`;

    if (ledger.length === 0) {
      els.ledgerTable.classList.add('hidden');
      els.ledgerEmpty.classList.remove('hidden');
      els.ledgerTbody.innerHTML = '';
      return;
    }

    els.ledgerTable.classList.remove('hidden');
    els.ledgerEmpty.classList.add('hidden');

    els.ledgerTbody.innerHTML = ledger
      .map((entry) => {
        const amountClass =
          entry.amount > 0 ? 'amount-pos' : entry.amount < 0 ? 'amount-neg' : 'amount-zero';
        return `
          <tr>
            <td>${escapeHtml(formatDateTime(entry.date))}</td>
            <td><span class="badge badge-level">${escapeHtml(entry.type)}</span></td>
            <td class="${amountClass}">${escapeHtml(formatSignedAmount(entry.amount))}</td>
            <td>${escapeHtml(entry.offerTitle)}</td>
            <td class="mono">${escapeHtml(entry.bookingId)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderSessions(state) {
    const memberId = state.currentMemberId;
    const memberMap = new Map(state.members.map((m) => [m.id, m]));
    const offerMap = new Map(state.offers.map((o) => [o.id, o]));

    const statusOrder = { Booked: 0, Completed: 1, Cancelled: 2 };
    const myBookings = state.bookings
      .filter((b) => b.learnerId === memberId)
      .slice()
      .sort((a, b) => {
        if (statusOrder[a.status] !== statusOrder[b.status]) {
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return new Date(a.start).getTime() - new Date(b.start).getTime();
      });

    const bookedCount = myBookings.filter((b) => b.status === 'Booked').length;
    const completedCount = myBookings.filter((b) => b.status === 'Completed').length;
    const cancelledCount = myBookings.filter((b) => b.status === 'Cancelled').length;

    els.sessionsSummaryPills.innerHTML = `
      <span class="badge badge-booked">Active: ${bookedCount} / 3</span>
      <span class="badge badge-completed">Completed: ${completedCount}</span>
      <span class="badge badge-cancelled">Cancelled: ${cancelledCount}</span>
    `;

    if (myBookings.length === 0) {
      els.sessionsList.innerHTML = '';
      els.sessionsEmpty.classList.remove('hidden');
      return;
    }

    els.sessionsEmpty.classList.add('hidden');
    els.sessionsList.innerHTML = myBookings
      .map((booking) => {
        const offer = offerMap.get(booking.offerId);
        const mentorName = memberMap.get(booking.mentorId)?.name || 'Unknown';
        const title = offer ? offer.title : 'Skill Session';
        const statusClass =
          booking.status === 'Booked'
            ? 'badge-booked'
            : booking.status === 'Completed'
            ? 'badge-completed'
            : 'badge-cancelled';

        let actionArea = '';
        if (booking.status === 'Booked') {
          actionArea = `
            <div class="session-actions">
              <span class="muted-text">Booked on ${escapeHtml(formatDateTime(booking.createdAt))}</span>
              <button
                type="button"
                class="btn btn-outline-danger btn-sm"
                data-cancel-booking="${escapeHtml(booking.id)}"
              >
                Cancel Booking
              </button>
            </div>
          `;
        } else if (booking.status === 'Completed') {
          const starsHtml = [1, 2, 3, 4, 5]
            .map((star) => {
              const filled = booking.rated && booking.rating >= star;
              return `
                <button
                  type="button"
                  class="star-btn ${filled ? 'is-filled' : ''}"
                  data-rate-booking="${escapeHtml(booking.id)}"
                  data-rate-stars="${star}"
                  aria-label="Rate ${star} out of 5 stars"
                >★</button>
              `;
            })
            .join('');

          const ratingLabel = booking.rated
            ? `Rated ${booking.rating}/5`
            : 'Rate this session:';

          actionArea = `
            <div class="session-actions">
              <div class="rating-control">
                <span class="muted-text">${ratingLabel}</span>
                <div class="star-buttons">${starsHtml}</div>
              </div>
            </div>
          `;
        } else {
          actionArea = `
            <div class="session-actions">
              <span class="muted-text">Slot released &amp; refund processed</span>
            </div>
          `;
        }

        return `
          <article class="card session-card">
            <div class="session-header">
              <div>
                <div class="mono muted-text">${escapeHtml(booking.id)}</div>
                <h3>${escapeHtml(title)}</h3>
              </div>
              <span class="badge ${statusClass}">${escapeHtml(booking.status)}</span>
            </div>
            <div class="session-meta">
              <span>Mentor: <strong>${escapeHtml(mentorName)}</strong></span>
              <span>Start: <strong>${escapeHtml(formatDateTime(booking.start))}</strong></span>
              <span>Cost: <strong>${booking.cost} credit${booking.cost === 1 ? '' : 's'}</strong></span>
            </div>
            ${actionArea}
          </article>
        `;
      })
      .join('');
  }

  function renderMentorDesk(state) {
    const memberId = state.currentMemberId;
    const memberMap = new Map(state.members.map((m) => [m.id, m]));
    const offerMap = new Map(state.offers.map((o) => [o.id, o]));
    const nowMs = Date.now();

    // My Published Offers
    const myOffers = state.offers.filter((o) => o.mentorId === memberId);
    els.myOffersCount.textContent = `${myOffers.length} offer${myOffers.length === 1 ? '' : 's'}`;

    if (myOffers.length === 0) {
      els.myOffersList.innerHTML = '';
      els.myOffersEmpty.classList.remove('hidden');
    } else {
      els.myOffersEmpty.classList.add('hidden');
      els.myOffersList.innerHTML = myOffers
        .map((offer) => {
          const openSlots = SkillSwapStore.getOpenSlots(offer, nowMs).length;
          const avg = SkillSwapStore.getAverageRating(offer);
          const ratingText = avg !== null ? `★ ${avg} (${offer.ratings.length})` : 'No ratings yet';
          return `
            <div class="my-offer-item">
              <div class="my-offer-item-top">
                <strong>${escapeHtml(offer.title)}</strong>
                <span class="cost-tag">${offer.cost} cr</span>
              </div>
              <div class="offer-meta-row">
                <span>${escapeHtml(offer.category)}</span>
                <span>${escapeHtml(offer.level)}</span>
                <span>${offer.duration} min</span>
                <span>${escapeHtml(ratingText)}</span>
                <span>${openSlots}/${offer.slots.length} open slots</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Bookings on My Offers (sorted by start time ascending)
    const mentorBookings = state.bookings
      .filter((b) => b.mentorId === memberId)
      .slice()
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    els.mentorBookingsCount.textContent = `${mentorBookings.length} booking${
      mentorBookings.length === 1 ? '' : 's'
    }`;

    if (mentorBookings.length === 0) {
      els.mentorBookingsTable.classList.add('hidden');
      els.mentorBookingsEmpty.classList.remove('hidden');
      els.mentorBookingsTbody.innerHTML = '';
      return;
    }

    els.mentorBookingsTable.classList.remove('hidden');
    els.mentorBookingsEmpty.classList.add('hidden');

    els.mentorBookingsTbody.innerHTML = mentorBookings
      .map((booking) => {
        const learnerName = memberMap.get(booking.learnerId)?.name || 'Unknown';
        const offerTitle = offerMap.get(booking.offerId)?.title || 'Skill Session';
        const statusClass =
          booking.status === 'Booked'
            ? 'badge-booked'
            : booking.status === 'Completed'
            ? 'badge-completed'
            : 'badge-cancelled';

        const actionCell =
          booking.status === 'Booked'
            ? `<button type="button" class="btn btn-primary btn-sm" data-complete-booking="${escapeHtml(
                booking.id
              )}">Mark Completed</button>`
            : '<span class="muted-text">—</span>';

        return `
          <tr>
            <td class="mono">${escapeHtml(booking.id)}</td>
            <td>${escapeHtml(learnerName)}</td>
            <td>${escapeHtml(offerTitle)}</td>
            <td>${escapeHtml(formatDateTime(booking.start))}</td>
            <td>${booking.cost}</td>
            <td><span class="badge ${statusClass}">${escapeHtml(booking.status)}</span></td>
            <td>${actionCell}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderAll() {
    const state = SkillSwapStore.getState();
    renderHeader(state);
    renderMarketplace(state);
    renderWallet(state);
    renderSessions(state);
    renderMentorDesk(state);
    if (uiState.slotModalOfferId) {
      renderSlotModal();
    }
  }

  /* ========================================================================
     Dynamic Slot Inputs for Create Offer Form
     ======================================================================== */

  function addSlotInputRow(defaultValue = '') {
    const row = document.createElement('div');
    row.className = 'slot-input-row';

    const input = document.createElement('input');
    input.type = 'datetime-local';
    input.className = 'slot-datetime-input';
    input.setAttribute('aria-label', 'Offer time slot');
    if (defaultValue) input.value = defaultValue;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-ghost btn-sm';
    removeBtn.setAttribute('aria-label', 'Remove this time slot');
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      row.remove();
    });

    row.appendChild(input);
    row.appendChild(removeBtn);
    els.slotInputsContainer.appendChild(row);
  }

  function resetSlotInputsWithDefault() {
    els.slotInputsContainer.innerHTML = '';
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    addSlotInputRow(formatLocalDatetimeInputValue(tomorrow));
  }

  /* ========================================================================
     CSV Export for Wallet Ledger
     ======================================================================== */

  function escapeCsvField(val) {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportLedgerCsv() {
    const memberId = SkillSwapStore.getCurrentMemberId();
    const member = SkillSwapStore.getMemberById(memberId);
    const ledger = SkillSwapStore.getMemberLedger(memberId);

    const header = ['Date', 'Type', 'Amount', 'Offer', 'Booking ID'];
    const rows = ledger.map((entry) => [
      entry.date,
      entry.type,
      entry.amount,
      entry.offerTitle,
      entry.bookingId
    ]);

    const csvContent = [header, ...rows]
      .map((row) => row.map(escapeCsvField).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (member?.name || memberId).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `skillswap-ledger-${safeName}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast('Ledger exported as CSV.', 'success');
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */

  function bindEvents() {
    // Mobile menu toggle
    els.menuToggle.addEventListener('click', () => {
      const open = els.primaryNav.classList.toggle('is-open');
      els.menuToggle.setAttribute('aria-expanded', String(open));
    });

    // View tabs
    els.navLinks.forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Brand click goes to Marketplace
    document.querySelector('[data-nav-brand]').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('marketplace');
    });

    // Acting as dropdown
    els.actingAsSelect.addEventListener('change', (e) => {
      const res = SkillSwapStore.setCurrentMember(e.target.value);
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      const member = SkillSwapStore.getMemberById(e.target.value);
      showToast(`Switched to ${member ? member.name : 'member'}.`, 'success');
      renderAll();
    });

    // Dark mode toggle
    els.themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Reset Demo button (with confirm modal)
    els.resetDemoBtn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Reset Demo Data?',
        message:
          'This will erase any new bookings, offers, and ratings, and restore the starting 5 members and 15 offers relative to the current time.',
        confirmText: 'Reset Demo',
        onConfirm: () => {
          const res = SkillSwapStore.resetDemo();
          closeConfirmModal();
          closeSlotModal();
          resetSlotInputsWithDefault();
          els.offerFormError.classList.add('hidden');
          showToast(res.message, 'success');
          renderAll();
        }
      });
    });

    // Marketplace filters
    els.searchInput.addEventListener('input', (e) => {
      uiState.search = e.target.value;
      renderMarketplace(SkillSwapStore.getState());
    });
    els.filterCategory.addEventListener('change', (e) => {
      uiState.category = e.target.value;
      renderMarketplace(SkillSwapStore.getState());
    });
    els.filterLevel.addEventListener('change', (e) => {
      uiState.level = e.target.value;
      renderMarketplace(SkillSwapStore.getState());
    });
    els.sortSelect.addEventListener('change', (e) => {
      uiState.sort = e.target.value;
      renderMarketplace(SkillSwapStore.getState());
    });
    els.clearFiltersBtn.addEventListener('click', () => {
      uiState.search = '';
      uiState.category = 'all';
      uiState.level = 'all';
      uiState.sort = 'default';
      els.searchInput.value = '';
      els.filterCategory.value = 'all';
      els.filterLevel.value = 'all';
      els.sortSelect.value = 'default';
      renderMarketplace(SkillSwapStore.getState());
    });

    // Marketplace "Book Slot" click (delegated across main & recommended grids)
    document.getElementById('view-marketplace').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-book-offer]');
      if (!btn) return;
      openSlotModal(btn.dataset.bookOffer);
    });

    // Slot picker modal actions
    els.slotModalList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-confirm-slot]');
      if (!btn || btn.disabled) return;
      const slotId = btn.dataset.confirmSlot;
      const offerId = uiState.slotModalOfferId;
      const learnerId = SkillSwapStore.getCurrentMemberId();

      const res = SkillSwapStore.bookSlot(learnerId, offerId, slotId);
      if (!res.ok) {
        els.slotModalError.textContent = res.message;
        els.slotModalError.classList.remove('hidden');
        showToast(res.message, 'error');
        return;
      }

      closeSlotModal();
      showToast(res.message, 'success');
      renderAll();
    });

    els.slotModalClose.addEventListener('click', closeSlotModal);
    els.slotModalCancel.addEventListener('click', closeSlotModal);
    els.slotModal.addEventListener('click', (e) => {
      if (e.target === els.slotModal) closeSlotModal();
    });

    // Confirm modal actions
    els.confirmModalOk.addEventListener('click', () => {
      if (typeof uiState.confirmCallback === 'function') {
        uiState.confirmCallback();
      }
    });
    els.confirmModalClose.addEventListener('click', closeConfirmModal);
    els.confirmModalCancel.addEventListener('click', closeConfirmModal);
    els.confirmModal.addEventListener('click', (e) => {
      if (e.target === els.confirmModal) closeConfirmModal();
    });

    // Close open modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!els.confirmModal.classList.contains('hidden')) closeConfirmModal();
      if (!els.slotModal.classList.contains('hidden')) closeSlotModal();
    });

    // Wallet CSV export
    els.exportCsvBtn.addEventListener('click', exportLedgerCsv);

    // My Sessions: Cancel & Rate actions
    els.sessionsList.addEventListener('click', (e) => {
      const cancelBtn = e.target.closest('[data-cancel-booking]');
      if (cancelBtn) {
        const bookingId = cancelBtn.dataset.cancelBooking;
        const state = SkillSwapStore.getState();
        const booking = state.bookings.find((b) => b.id === bookingId);
        if (!booking) return;

        const expectedRefund = SkillSwapStore.previewCancellationRefund(booking);
        const isFull = expectedRefund === booking.cost;
        const policyNote = isFull
          ? `Since start is at least 2 hours away, you will receive a full refund of ${expectedRefund} credit(s).`
          : `Since start is less than 2 hours away, you will receive a 50% refund of ${expectedRefund} credit(s).`;

        openConfirmModal({
          title: `Cancel Booking ${booking.id}?`,
          message: `${policyNote} The time slot will be freed for other learners.`,
          confirmText: 'Cancel Booking',
          onConfirm: () => {
            const res = SkillSwapStore.cancelBooking(
              bookingId,
              SkillSwapStore.getCurrentMemberId()
            );
            closeConfirmModal();
            if (!res.ok) {
              showToast(res.message, 'error');
              return;
            }
            showToast(res.message, 'success');
            renderAll();
          }
        });
        return;
      }

      const rateBtn = e.target.closest('[data-rate-booking]');
      if (rateBtn) {
        const bookingId = rateBtn.dataset.rateBooking;
        const stars = Number(rateBtn.dataset.rateStars);
        const res = SkillSwapStore.rateBooking(
          bookingId,
          SkillSwapStore.getCurrentMemberId(),
          stars
        );
        if (!res.ok) {
          showToast(res.message, 'error');
          return;
        }
        showToast(res.message, 'success');
        renderAll();
      }
    });

    // Mentor Desk: Add slot input & Create Offer submit
    els.addSlotInputBtn.addEventListener('click', () => {
      const tomorrow = new Date(Date.now() + 48 * 60 * 60 * 1000);
      tomorrow.setMinutes(0, 0, 0);
      addSlotInputRow(formatLocalDatetimeInputValue(tomorrow));
    });

    els.createOfferForm.addEventListener('submit', (e) => {
      e.preventDefault();
      els.offerFormError.classList.add('hidden');
      els.offerFormError.textContent = '';

      const slotInputs = Array.from(
        els.slotInputsContainer.querySelectorAll('.slot-datetime-input')
      );
      const slotStarts = slotInputs.map((input) => input.value);

      const res = SkillSwapStore.createOffer(SkillSwapStore.getCurrentMemberId(), {
        title: els.offerTitle.value,
        category: els.offerCategory.value,
        level: els.offerLevel.value,
        duration: els.offerDuration.value,
        cost: els.offerCost.value,
        slotStarts
      });

      if (!res.ok) {
        els.offerFormError.textContent = res.message;
        els.offerFormError.classList.remove('hidden');
        showToast(res.message, 'error');
        return;
      }

      els.createOfferForm.reset();
      els.offerDuration.value = '60';
      els.offerCost.value = '2';
      resetSlotInputsWithDefault();
      showToast(res.message, 'success');
      renderAll();
    });

    // Mentor Desk: Mark Completed button
    els.mentorBookingsTbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-complete-booking]');
      if (!btn) return;
      const bookingId = btn.dataset.completeBooking;
      const res = SkillSwapStore.completeBooking(
        bookingId,
        SkillSwapStore.getCurrentMemberId()
      );
      if (!res.ok) {
        showToast(res.message, 'error');
        return;
      }
      showToast(res.message, 'success');
      renderAll();
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */

  document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    initTheme();
    SkillSwapStore.init();
    resetSlotInputsWithDefault();
    bindEvents();
    renderAll();
  });
})();
