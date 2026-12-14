/**
 * store.js - Single Source of Truth & Business Rules for SkillSwap
 *
 * All application state mutations and validations live here.
 * Every public action returns { ok: true, ... } or { ok: false, message }.
 * Balances are NEVER stored directly; they are always derived from:
 *   startingCredits + sum(member ledger entries)
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'skillswap_state_v1';
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  const MIN_MS = 60 * 1000;
  const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const VALID_DURATIONS = [30, 60];
  const MAX_ACTIVE_BOOKINGS = 3;

  let state = null;

  /**
   * Resolves the Data module whether running in a browser or Node test runner.
   */
  function getDataModule() {
    if (global.SkillSwapData) return global.SkillSwapData;
    if (typeof require === 'function') {
      return require('./data.js');
    }
    throw new Error('SkillSwapData module is not loaded.');
  }

  /**
   * Generates a unique ID with a readable prefix (e.g., "BK-...").
   */
  function generateId(prefix) {
    const timePart = Date.now().toString(36).toUpperCase();
    const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${timePart}-${randPart}`;
  }

  /**
   * Persists the full state object to localStorage after every change.
   */
  function persist() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist SkillSwap state:', err);
    }
  }

  /**
   * Loads persisted state from localStorage or generates fresh seed data if empty/invalid.
   */
  function init() {
    let loaded = null;
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed &&
            Array.isArray(parsed.members) &&
            Array.isArray(parsed.offers) &&
            Array.isArray(parsed.bookings) &&
            Array.isArray(parsed.ledger)
          ) {
            loaded = parsed;
          }
        }
      } catch (err) {
        console.warn('Corrupted localStorage state; re-seeding.', err);
      }
    }

    if (loaded) {
      state = loaded;
    } else {
      state = getDataModule().createSeedData();
      persist();
    }
    return getState();
  }

  /**
   * Restores the initial demo state relative to the current time.
   */
  function resetDemo() {
    state = getDataModule().createSeedData();
    persist();
    return { ok: true, message: 'Demo data restored to initial state.' };
  }

  /**
   * Ensures state is initialized before any read or write.
   */
  function ensureInit() {
    if (!state) init();
  }

  /**
   * Returns a deep-cloned snapshot of state so UI code cannot mutate state directly.
   */
  function getState() {
    ensureInit();
    return JSON.parse(JSON.stringify(state));
  }

  function getMembers() {
    ensureInit();
    return state.members.map((m) => ({ ...m }));
  }

  function getMemberById(memberId) {
    ensureInit();
    const member = state.members.find((m) => m.id === memberId);
    return member ? { ...member } : null;
  }

  function getCurrentMemberId() {
    ensureInit();
    return state.currentMemberId;
  }

  function setCurrentMember(memberId) {
    ensureInit();
    const exists = state.members.some((m) => m.id === memberId);
    if (!exists) {
      return { ok: false, message: 'Selected member does not exist.' };
    }
    state.currentMemberId = memberId;
    persist();
    return { ok: true, currentMemberId: memberId };
  }

  /**
   * Computes a member's credit balance strictly from startingCredits + sum(ledger).
   */
  function getBalance(memberId) {
    ensureInit();
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return 0;
    const ledgerSum = state.ledger
      .filter((entry) => entry.memberId === memberId)
      .reduce((sum, entry) => sum + entry.amount, 0);
    return member.startingCredits + ledgerSum;
  }

  /**
   * Returns exact breakdown for the Wallet reconciliation display.
   */
  function getLedgerReconciliation(memberId) {
    ensureInit();
    const member = state.members.find((m) => m.id === memberId);
    if (!member) {
      return { startingCredits: 0, ledgerTotal: 0, balance: 0 };
    }
    const ledgerTotal = state.ledger
      .filter((entry) => entry.memberId === memberId)
      .reduce((sum, entry) => sum + entry.amount, 0);
    return {
      startingCredits: member.startingCredits,
      ledgerTotal,
      balance: member.startingCredits + ledgerTotal
    };
  }

  /**
   * Returns all ledger entries for a member sorted newest first.
   */
  function getMemberLedger(memberId) {
    ensureInit();
    return state.ledger
      .filter((entry) => entry.memberId === memberId)
      .map((entry) => ({ ...entry }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  /**
   * Computes average rating for an offer, or null if no ratings exist yet.
   */
  function getAverageRating(offer) {
    if (!offer || !Array.isArray(offer.ratings) || offer.ratings.length === 0) {
      return null;
    }
    const sum = offer.ratings.reduce((acc, r) => acc + r, 0);
    return Number((sum / offer.ratings.length).toFixed(1));
  }

  /**
   * Returns unbooked future slots for an offer, sorted chronologically.
   */
  function getOpenSlots(offer, nowMs = Date.now()) {
    if (!offer || !Array.isArray(offer.slots)) return [];
    return offer.slots
      .filter((slot) => slot.bookingId === null && new Date(slot.start).getTime() > nowMs)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }

  /**
   * Books a time slot for a learner.
   * Validates rules in the exact specified order:
   *   1. Own offer check
   *   2. Slot availability check
   *   3. Past slot check
   *   4. Max 3 active (Booked) bookings check
   *   5. Overlapping time interval check
   *   6. Sufficient credit balance check
   */
  function bookSlot(learnerId, offerId, slotId) {
    ensureInit();
    const now = Date.now();

    const learner = state.members.find((m) => m.id === learnerId);
    if (!learner) {
      return { ok: false, message: 'Learner account not found.' };
    }

    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) {
      return { ok: false, message: 'Skill offer not found.' };
    }

    const slot = offer.slots.find((s) => s.id === slotId);
    if (!slot) {
      return { ok: false, message: 'Selected time slot not found.' };
    }

    // Rule 1: Learner cannot book their own offer
    if (offer.mentorId === learnerId) {
      return { ok: false, message: 'You cannot book your own offer.' };
    }

    // Rule 2: Slot must not already be taken
    if (slot.bookingId !== null) {
      return { ok: false, message: 'This slot is no longer available.' };
    }

    // Rule 3: Slot start time must be in the future
    const startMs = new Date(slot.start).getTime();
    if (Number.isNaN(startMs) || startMs <= now) {
      return { ok: false, message: 'This slot has already started or passed.' };
    }

    const activeBookings = state.bookings.filter(
      (b) => b.learnerId === learnerId && b.status === 'Booked'
    );

    // Rule 4: Learner can have at most 3 active (Booked) bookings
    if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        message: 'Booking limit reached: you can have at most 3 active bookings.'
      };
    }

    // Rule 5: Learner cannot have another Booked session overlapping [start, end)
    const endMs = startMs + offer.duration * MIN_MS;
    const hasOverlap = activeBookings.some((b) => {
      const bStart = new Date(b.start).getTime();
      const bEnd = new Date(b.end).getTime();
      return startMs < bEnd && bStart < endMs;
    });
    if (hasOverlap) {
      return { ok: false, message: 'You already have a session that overlaps this time.' };
    }

    // Rule 6: Learner must have enough credits
    const currentBalance = getBalance(learnerId);
    if (currentBalance < offer.cost) {
      return {
        ok: false,
        message: `Not enough credits. You need ${offer.cost} but have ${currentBalance}.`
      };
    }

    // All checks passed -> create booking, occupy slot, and append negative ledger entry
    const bookingId = generateId('BK');
    const nowIso = new Date(now).toISOString();
    const booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      learnerId,
      mentorId: offer.mentorId,
      start: slot.start,
      end: new Date(endMs).toISOString(),
      cost: offer.cost,
      status: 'Booked',
      rated: false,
      rating: null,
      createdAt: nowIso
    };

    slot.bookingId = bookingId;
    state.bookings.push(booking);
    state.ledger.push({
      id: generateId('LG'),
      memberId: learnerId,
      type: 'booking',
      amount: -offer.cost,
      bookingId,
      offerTitle: offer.title,
      date: nowIso
    });

    persist();
    return {
      ok: true,
      booking: { ...booking },
      message: `Session booked! Confirmation ID: ${bookingId}`
    };
  }

  /**
   * Computes expected refund for a booking if cancelled right now.
   */
  function previewCancellationRefund(booking, nowMs = Date.now()) {
    const startMs = new Date(booking.start).getTime();
    if (startMs - nowMs >= TWO_HOURS_MS) {
      return booking.cost;
    }
    return Math.floor(booking.cost * 0.5);
  }

  /**
   * Cancels a Booked session, frees the slot, and records a refund ledger entry.
   * Refund rule:
   *   - >= 2 hours before start: full refund
   *   - < 2 hours before start: Math.floor(cost * 0.5)
   */
  function cancelBooking(bookingId, actorId) {
    ensureInit();
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, message: 'Booking not found.' };
    }
    if (actorId && booking.learnerId !== actorId) {
      return { ok: false, message: 'Only the learner can cancel this booking.' };
    }
    if (booking.status === 'Completed') {
      return { ok: false, message: 'Completed sessions cannot be cancelled.' };
    }
    if (booking.status === 'Cancelled') {
      return { ok: false, message: 'This booking is already cancelled.' };
    }

    const now = Date.now();
    const refund = previewCancellationRefund(booking, now);

    // Update booking status and release the slot so others can book it again
    booking.status = 'Cancelled';
    const offer = state.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      const slot = offer.slots.find((s) => s.id === booking.slotId);
      if (slot) {
        slot.bookingId = null;
      }
    }

    state.ledger.push({
      id: generateId('LG'),
      memberId: booking.learnerId,
      type: 'refund',
      amount: refund,
      bookingId: booking.id,
      offerTitle: offer ? offer.title : 'Skill Session',
      date: new Date(now).toISOString()
    });

    persist();
    return {
      ok: true,
      refund,
      booking: { ...booking },
      message: `Booking ${booking.id} cancelled. Refunded ${refund} credit${refund === 1 ? '' : 's'}.`
    };
  }

  /**
   * Marks a Booked session as Completed and credits the mentor's wallet.
   * Credits transfer to the mentor ONLY upon completion.
   */
  function completeBooking(bookingId, mentorId) {
    ensureInit();
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, message: 'Booking not found.' };
    }
    if (mentorId && booking.mentorId !== mentorId) {
      return { ok: false, message: 'Only the assigned mentor can complete this session.' };
    }
    if (booking.status === 'Cancelled') {
      return { ok: false, message: 'Cannot complete a cancelled session.' };
    }
    if (booking.status === 'Completed') {
      return { ok: false, message: 'This session is already completed.' };
    }

    const now = Date.now();
    const startMs = new Date(booking.start).getTime();
    if (startMs > now) {
      return { ok: false, message: 'Cannot complete a session before it starts.' };
    }

    booking.status = 'Completed';
    const offer = state.offers.find((o) => o.id === booking.offerId);

    state.ledger.push({
      id: generateId('LG'),
      memberId: booking.mentorId,
      type: 'earning',
      amount: booking.cost,
      bookingId: booking.id,
      offerTitle: offer ? offer.title : 'Skill Session',
      date: new Date(now).toISOString()
    });

    persist();
    return {
      ok: true,
      booking: { ...booking },
      message: `Session ${booking.id} marked Completed! +${booking.cost} credit${booking.cost === 1 ? '' : 's'} earned.`
    };
  }

  /**
   * Submits a 1-5 star rating for a Completed booking (strictly once per booking).
   */
  function rateBooking(bookingId, learnerId, stars) {
    ensureInit();
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, message: 'Booking not found.' };
    }
    if (learnerId && booking.learnerId !== learnerId) {
      return { ok: false, message: 'Only the learner can rate this session.' };
    }
    if (booking.status !== 'Completed') {
      return { ok: false, message: 'You can only rate completed sessions.' };
    }
    if (booking.rated) {
      return { ok: false, message: 'You have already rated this session.' };
    }

    const numericStars = Number(stars);
    if (!Number.isInteger(numericStars) || numericStars < 1 || numericStars > 5) {
      return { ok: false, message: 'Rating must be a whole number from 1 to 5.' };
    }

    const offer = state.offers.find((o) => o.id === booking.offerId);
    if (!offer) {
      return { ok: false, message: 'Related offer not found.' };
    }

    booking.rated = true;
    booking.rating = numericStars;
    offer.ratings.push(numericStars);

    persist();
    return {
      ok: true,
      booking: { ...booking },
      message: `Rated "${offer.title}" ${numericStars}/5 stars.`
    };
  }

  /**
   * Creates a new skill offer for the current mentor with one or more future slots.
   */
  function createOffer(mentorId, payload) {
    ensureInit();
    const mentor = state.members.find((m) => m.id === mentorId);
    if (!mentor) {
      return { ok: false, message: 'Mentor account not found.' };
    }

    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!title) {
      return { ok: false, message: 'Please enter a skill offer title.' };
    }

    const category = typeof payload.category === 'string' ? payload.category.trim() : '';
    if (!category) {
      return { ok: false, message: 'Please select a category.' };
    }

    if (!VALID_LEVELS.includes(payload.level)) {
      return { ok: false, message: 'Please select a valid skill level.' };
    }

    const duration = Number(payload.duration);
    if (!VALID_DURATIONS.includes(duration)) {
      return { ok: false, message: 'Duration must be 30 or 60 minutes.' };
    }

    const cost = Number(payload.cost);
    if (!Number.isInteger(cost) || cost < 1 || cost > 5) {
      return { ok: false, message: 'Credit cost must be a whole number between 1 and 5.' };
    }

    const rawSlots = Array.isArray(payload.slotStarts) ? payload.slotStarts : [];
    const cleanedStarts = rawSlots.map((s) => (typeof s === 'string' ? s.trim() : '')).filter(Boolean);
    if (cleanedStarts.length === 0) {
      return { ok: false, message: 'Please add at least one time slot.' };
    }

    const now = Date.now();
    const seenMs = new Set();
    const slots = [];
    for (let i = 0; i < cleanedStarts.length; i++) {
      const ms = new Date(cleanedStarts[i]).getTime();
      if (Number.isNaN(ms)) {
        return { ok: false, message: `Slot #${i + 1} is not a valid date/time.` };
      }
      if (ms <= now) {
        return { ok: false, message: `Slot #${i + 1} must be in the future.` };
      }
      if (seenMs.has(ms)) {
        return { ok: false, message: 'Duplicate time slots are not allowed.' };
      }
      seenMs.add(ms);
      slots.push({
        id: generateId('SL') + '-' + (i + 1),
        start: new Date(ms).toISOString(),
        bookingId: null
      });
    }

    slots.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    const offer = {
      id: generateId('OF'),
      title,
      mentorId,
      category,
      level: payload.level,
      duration,
      cost,
      ratings: [],
      slots
    };

    state.offers.unshift(offer);
    persist();
    return {
      ok: true,
      offer: { ...offer },
      message: `Offer "${title}" published with ${slots.length} slot${slots.length === 1 ? '' : 's'}.`
    };
  }

  /**
   * Returns personalized offer recommendations based on categories the member booked before.
   */
  function getRecommendedOffers(memberId, limit = 3) {
    ensureInit();
    const now = Date.now();
    const offerMap = new Map(state.offers.map((o) => [o.id, o]));
    const bookedCategories = new Set();

    state.bookings.forEach((b) => {
      if (b.learnerId === memberId && b.status !== 'Cancelled') {
        const offer = offerMap.get(b.offerId);
        if (offer) bookedCategories.add(offer.category);
      }
    });

    if (bookedCategories.size === 0) return [];

    return state.offers
      .filter((o) => {
        if (o.mentorId === memberId) return false;
        if (!bookedCategories.has(o.category)) return false;
        return getOpenSlots(o, now).length > 0;
      })
      .sort((a, b) => (getAverageRating(b) || 0) - (getAverageRating(a) || 0))
      .slice(0, limit)
      .map((o) => ({ ...o }));
  }

  /**
   * Computes mentor leaderboard ranked by completed sessions, then average rating.
   */
  function getMentorLeaderboard() {
    ensureInit();
    return state.members
      .map((member) => {
        const completedSessions = state.bookings.filter(
          (b) => b.mentorId === member.id && b.status === 'Completed'
        ).length;

        const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
        const allRatings = mentorOffers.flatMap((o) => o.ratings || []);
        const avgRating =
          allRatings.length > 0
            ? Number((allRatings.reduce((s, r) => s + r, 0) / allRatings.length).toFixed(1))
            : null;

        return {
          memberId: member.id,
          name: member.name,
          completedSessions,
          offerCount: mentorOffers.length,
          avgRating,
          ratingCount: allRatings.length
        };
      })
      .sort((a, b) => {
        if (b.completedSessions !== a.completedSessions) {
          return b.completedSessions - a.completedSessions;
        }
        return (b.avgRating || 0) - (a.avgRating || 0);
      });
  }

  const api = {
    STORAGE_KEY,
    init,
    resetDemo,
    getState,
    getMembers,
    getMemberById,
    getCurrentMemberId,
    setCurrentMember,
    getBalance,
    getLedgerReconciliation,
    getMemberLedger,
    getAverageRating,
    getOpenSlots,
    previewCancellationRefund,
    bookSlot,
    cancelBooking,
    completeBooking,
    rateBooking,
    createOffer,
    getRecommendedOffers,
    getMentorLeaderboard
  };

  global.SkillSwapStore = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
