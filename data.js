/**
 * data.js - Seed Data Generator for SkillSwap
 *
 * Generates initial demo members, skill offers, bookings, and matching ledger
 * entries relative to the current wall-clock time (Date.now()).
 * Keeping generation relative ensures slots are fresh on first load and Reset Demo.
 */
(function (global) {
  'use strict';

  const HOUR_MS = 60 * 60 * 1000;
  const MIN_MS = 60 * 1000;

  /**
   * Returns an ISO timestamp offset by a number of minutes from `baseMs`.
   */
  function offsetMinutesIso(baseMs, minutes) {
    return new Date(baseMs + minutes * MIN_MS).toISOString();
  }

  /**
   * Returns an ISO timestamp offset by a number of hours from `baseMs`.
   */
  function offsetHoursIso(baseMs, hours) {
    return new Date(baseMs + hours * HOUR_MS).toISOString();
  }

  /**
   * Builds a fresh, self-consistent initial dataset relative to current time.
   * Every balance reconciles strictly via: startingCredits + sum(ledger amounts).
   */
  function createSeedData() {
    const now = Date.now();

    // 5 fictional demo members, each acting as both learner and mentor.
    // Note: Balances are NEVER stored on member objects; they are computed from ledger.
    const members = [
      { id: 'm1', name: 'Aarav', startingCredits: 10 },
      { id: 'm2', name: 'Meera', startingCredits: 10 },
      { id: 'm3', name: 'Kabir', startingCredits: 10 },
      { id: 'm4', name: 'Sana', startingCredits: 10 },
      { id: 'm5', name: 'Rohan', startingCredits: 10 }
    ];

    // Special seed timestamps relative to `now`
    const tIn1Hour = offsetMinutesIso(now, 60);        // < 2h -> tests 50% refund
    const tIn6Hours = offsetHoursIso(now, 6);          // >= 2h -> tests full refund
    const t30MinAgo = offsetMinutesIso(now, -30);      // started -> mentor can Mark Completed
    const t2DaysAgo = offsetHoursIso(now, -48);        // completed past session (unrated)
    const t4DaysAgo = offsetHoursIso(now, -96);        // completed past session (rated)

    // Pre-seeded booking IDs so slots and ledger entries link deterministically
    const BK_1H = 'BK-SEED-101';
    const BK_6H = 'BK-SEED-102';
    const BK_STARTED = 'BK-SEED-103';
    const BK_DONE_UNRATED = 'BK-SEED-104';
    const BK_DONE_RATED = 'BK-SEED-105';
    const BK_FUTURE_MENTOR = 'BK-SEED-106';
    const BK_FULL_1 = 'BK-SEED-107';
    const BK_FULL_2 = 'BK-SEED-108';
    const BK_FULL_3 = 'BK-SEED-109';

    // 15 offers across 8 categories, mixed levels, 30/60 min, costs 1-5
    const offers = [
      {
        id: 'o1',
        title: 'JavaScript Async & Promises',
        mentorId: 'm1',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        cost: 2,
        ratings: [5, 4, 5],
        slots: [
          { id: 'o1-s0', start: t4DaysAgo, bookingId: BK_DONE_RATED },
          { id: 'o1-s1', start: t30MinAgo, bookingId: BK_STARTED },
          { id: 'o1-s2', start: offsetHoursIso(now, 20), bookingId: BK_FUTURE_MENTOR },
          { id: 'o1-s3', start: offsetHoursIso(now, 44), bookingId: null },
          { id: 'o1-s4', start: offsetHoursIso(now, 92), bookingId: null }
        ]
      },
      {
        id: 'o2',
        title: 'Figma Auto-Layout & Components',
        mentorId: 'm2',
        category: 'Design',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        ratings: [5, 5],
        slots: [
          { id: 'o2-s1', start: offsetHoursIso(now, 24), bookingId: null },
          { id: 'o2-s2', start: offsetHoursIso(now, 48), bookingId: null },
          { id: 'o2-s3', start: offsetHoursIso(now, 74), bookingId: null },
          { id: 'o2-s4', start: offsetHoursIso(now, 120), bookingId: null }
        ]
      },
      {
        id: 'o3',
        title: 'Acoustic Guitar Chord Progressions',
        mentorId: 'm3',
        category: 'Music',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        ratings: [4, 5, 4],
        slots: [
          { id: 'o3-s0', start: t2DaysAgo, bookingId: BK_DONE_UNRATED },
          { id: 'o3-s1', start: offsetHoursIso(now, 26), bookingId: null },
          { id: 'o3-s2', start: offsetHoursIso(now, 50), bookingId: null },
          { id: 'o3-s3', start: offsetHoursIso(now, 96), bookingId: null }
        ]
      },
      {
        id: 'o4',
        title: 'Conversational Spanish Basics',
        mentorId: 'm4',
        category: 'Languages',
        level: 'Beginner',
        duration: 30,
        cost: 1,
        ratings: [5, 4],
        slots: [
          // Shares +24h window with o2 so overlap validation is easy to test
          { id: 'o4-s1', start: offsetHoursIso(now, 24), bookingId: null },
          { id: 'o4-s2', start: offsetHoursIso(now, 42), bookingId: null },
          { id: 'o4-s3', start: offsetHoursIso(now, 66), bookingId: null },
          { id: 'o4-s4', start: offsetHoursIso(now, 114), bookingId: null }
        ]
      },
      {
        id: 'o5',
        title: 'Linear Algebra Intuition',
        mentorId: 'm5',
        category: 'Maths',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        ratings: [4, 4, 5],
        slots: [
          { id: 'o5-s1', start: offsetMinutesIso(now, 24 * 60 + 30), bookingId: null },
          { id: 'o5-s2', start: offsetHoursIso(now, 40), bookingId: null },
          { id: 'o5-s3', start: offsetHoursIso(now, 88), bookingId: null },
          { id: 'o5-s4', start: offsetHoursIso(now, 136), bookingId: null }
        ]
      },
      {
        id: 'o6',
        title: 'Python Algorithms & Problem Solving',
        mentorId: 'm1',
        category: 'Programming',
        level: 'Advanced',
        duration: 60,
        cost: 4,
        ratings: [5, 5, 4],
        slots: [
          { id: 'o6-s1', start: offsetHoursIso(now, 22), bookingId: null },
          { id: 'o6-s2', start: offsetHoursIso(now, 46), bookingId: null },
          { id: 'o6-s3', start: offsetHoursIso(now, 70), bookingId: null },
          { id: 'o6-s4', start: offsetHoursIso(now, 118), bookingId: null }
        ]
      },
      {
        id: 'o7',
        title: 'UI Accessibility & Contrast Audit',
        mentorId: 'm2',
        category: 'Design',
        level: 'Advanced',
        duration: 30,
        cost: 2,
        ratings: [5],
        slots: [
          { id: 'o7-s1', start: offsetHoursIso(now, 28), bookingId: null },
          { id: 'o7-s2', start: offsetHoursIso(now, 52), bookingId: null },
          { id: 'o7-s3', start: offsetHoursIso(now, 100), bookingId: null }
        ]
      },
      {
        id: 'o8',
        title: 'Vanilla DOM & State Patterns',
        mentorId: 'm1',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        cost: 3,
        ratings: [], // Deliberately empty to demonstrate "No ratings yet"
        slots: [
          { id: 'o8-s1', start: offsetHoursIso(now, 30), bookingId: null },
          { id: 'o8-s2', start: offsetHoursIso(now, 54), bookingId: null },
          { id: 'o8-s3', start: offsetHoursIso(now, 78), bookingId: null },
          { id: 'o8-s4', start: offsetHoursIso(now, 126), bookingId: null }
        ]
      },
      {
        id: 'o9',
        title: 'Music Theory: Scales & Intervals',
        mentorId: 'm3',
        category: 'Music',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        ratings: [4, 5],
        slots: [
          { id: 'o9-s0', start: tIn1Hour, bookingId: BK_1H },
          { id: 'o9-s1', start: offsetHoursIso(now, 25), bookingId: null },
          { id: 'o9-s2', start: offsetHoursIso(now, 49), bookingId: null },
          { id: 'o9-s3', start: offsetHoursIso(now, 97), bookingId: null }
        ]
      },
      {
        id: 'o10',
        title: 'Japanese Hiragana Crash Course',
        mentorId: 'm4',
        category: 'Languages',
        level: 'Beginner',
        duration: 60,
        cost: 4,
        ratings: [5, 5, 5],
        slots: [
          { id: 'o10-s0', start: tIn6Hours, bookingId: BK_6H },
          { id: 'o10-s1', start: offsetHoursIso(now, 32), bookingId: null },
          { id: 'o10-s2', start: offsetHoursIso(now, 56), bookingId: null },
          { id: 'o10-s3', start: offsetHoursIso(now, 104), bookingId: null }
        ]
      },
      {
        id: 'o11',
        title: 'Calculus Derivatives Workshop',
        mentorId: 'm5',
        category: 'Maths',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        ratings: [4],
        slots: [
          { id: 'o11-s1', start: offsetHoursIso(now, 19), bookingId: null },
          { id: 'o11-s2', start: offsetHoursIso(now, 43), bookingId: null },
          { id: 'o11-s3', start: offsetHoursIso(now, 91), bookingId: null }
        ]
      },
      {
        id: 'o12',
        title: 'Street Photography Composition',
        mentorId: 'm4',
        category: 'Photography',
        level: 'Intermediate',
        duration: 60,
        cost: 3,
        ratings: [5, 4],
        slots: [
          { id: 'o12-s1', start: offsetHoursIso(now, 27), bookingId: null },
          { id: 'o12-s2', start: offsetHoursIso(now, 51), bookingId: null },
          { id: 'o12-s3', start: offsetHoursIso(now, 75), bookingId: null },
          { id: 'o12-s4', start: offsetHoursIso(now, 123), bookingId: null }
        ]
      },
      {
        id: 'o13',
        title: 'Mobility & Desk Posture Flow',
        mentorId: 'm2',
        category: 'Fitness',
        level: 'Beginner',
        duration: 30,
        cost: 1,
        ratings: [5, 5, 4],
        slots: [
          { id: 'o13-s1', start: offsetHoursIso(now, 15), bookingId: null },
          { id: 'o13-s2', start: offsetHoursIso(now, 39), bookingId: null },
          { id: 'o13-s3', start: offsetHoursIso(now, 63), bookingId: null },
          { id: 'o13-s4', start: offsetHoursIso(now, 111), bookingId: null }
        ]
      },
      {
        id: 'o14',
        title: 'Portrait Lighting Fundamentals',
        mentorId: 'm5',
        category: 'Photography',
        level: 'Beginner',
        duration: 30,
        cost: 1,
        ratings: [4, 5],
        // All 3 slots booked -> displays "Fully Booked" badge in Marketplace
        slots: [
          { id: 'o14-s1', start: offsetHoursIso(now, 28), bookingId: BK_FULL_1 },
          { id: 'o14-s2', start: offsetHoursIso(now, 52), bookingId: BK_FULL_2 },
          { id: 'o14-s3', start: offsetHoursIso(now, 76), bookingId: BK_FULL_3 }
        ]
      },
      {
        id: 'o15',
        title: 'Technical Writing & System Docs',
        mentorId: 'm3',
        category: 'Writing',
        level: 'Advanced',
        duration: 60,
        cost: 5,
        ratings: [5],
        slots: [
          { id: 'o15-s1', start: offsetHoursIso(now, 34), bookingId: null },
          { id: 'o15-s2', start: offsetHoursIso(now, 58), bookingId: null },
          { id: 'o15-s3', start: offsetHoursIso(now, 106), bookingId: null }
        ]
      }
    ];

    // Helper to build a booking + its matching end timestamp
    function makeBooking({ id, offer, slot, learnerId, status, rated, rating, createdAt }) {
      const end = new Date(new Date(slot.start).getTime() + offer.duration * MIN_MS).toISOString();
      return {
        id,
        offerId: offer.id,
        slotId: slot.id,
        learnerId,
        mentorId: offer.mentorId,
        start: slot.start,
        end,
        cost: offer.cost,
        status,
        rated,
        rating,
        createdAt
      };
    }

    const offerById = Object.fromEntries(offers.map((o) => [o.id, o]));
    const slotById = {};
    offers.forEach((o) => o.slots.forEach((s) => { slotById[s.id] = s; }));

    const bookings = [
      // Meera's 1h pre-booked session (cost 3 -> 50% refund = 1 if cancelled now)
      makeBooking({
        id: BK_1H,
        offer: offerById.o9,
        slot: slotById['o9-s0'],
        learnerId: 'm2',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -5)
      }),
      // Meera's 6h pre-booked session (cost 4 -> full refund = 4 if cancelled now)
      makeBooking({
        id: BK_6H,
        offer: offerById.o10,
        slot: slotById['o10-s0'],
        learnerId: 'm2',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -4)
      }),
      // Meera's session on Aarav's offer that started 30m ago (Aarav can mark Completed now)
      makeBooking({
        id: BK_STARTED,
        offer: offerById.o1,
        slot: slotById['o1-s1'],
        learnerId: 'm2',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -12)
      }),
      // Aarav's already Completed session (unrated -> test rating & rate-twice block)
      makeBooking({
        id: BK_DONE_UNRATED,
        offer: offerById.o3,
        slot: slotById['o3-s0'],
        learnerId: 'm1',
        status: 'Completed',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -72)
      }),
      // Past Completed session mentored by Aarav (balances Aarav back to 10 credits)
      makeBooking({
        id: BK_DONE_RATED,
        offer: offerById.o1,
        slot: slotById['o1-s0'],
        learnerId: 'm5',
        status: 'Completed',
        rated: true,
        rating: 5,
        createdAt: offsetHoursIso(now, -120)
      }),
      // Future Booked session on Aarav's offer (tests Mentor completing before start is blocked)
      makeBooking({
        id: BK_FUTURE_MENTOR,
        offer: offerById.o1,
        slot: slotById['o1-s2'],
        learnerId: 'm5',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -3)
      }),
      // 3 bookings that fill all slots of o14 ("Fully Booked")
      makeBooking({
        id: BK_FULL_1,
        offer: offerById.o14,
        slot: slotById['o14-s1'],
        learnerId: 'm3',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -8)
      }),
      makeBooking({
        id: BK_FULL_2,
        offer: offerById.o14,
        slot: slotById['o14-s2'],
        learnerId: 'm4',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -7)
      }),
      makeBooking({
        id: BK_FULL_3,
        offer: offerById.o14,
        slot: slotById['o14-s3'],
        learnerId: 'm3',
        status: 'Booked',
        rated: false,
        rating: null,
        createdAt: offsetHoursIso(now, -6)
      })
    ];

    // Matching ledger entries so every member's balance reconciles exactly:
    // - Aarav (m1): 10 - 2 (o3) + 2 (o1 earning) = 10
    // - Meera (m2): 10 - 3 (o9) - 4 (o10) - 2 (o1) = 1
    // - Kabir (m3): 10 + 2 (o3 earning) - 1 (o14) - 1 (o14) = 10
    // - Sana (m4):  10 - 1 (o14) = 9
    // - Rohan (m5): 10 - 2 (o1 completed) - 2 (o1 future) = 6
    const ledger = [
      {
        id: 'LG-SEED-01',
        memberId: 'm5',
        type: 'booking',
        amount: -2,
        bookingId: BK_DONE_RATED,
        offerTitle: offerById.o1.title,
        date: offsetHoursIso(now, -120)
      },
      {
        id: 'LG-SEED-02',
        memberId: 'm1',
        type: 'earning',
        amount: 2,
        bookingId: BK_DONE_RATED,
        offerTitle: offerById.o1.title,
        date: offsetHoursIso(now, -95)
      },
      {
        id: 'LG-SEED-03',
        memberId: 'm1',
        type: 'booking',
        amount: -2,
        bookingId: BK_DONE_UNRATED,
        offerTitle: offerById.o3.title,
        date: offsetHoursIso(now, -72)
      },
      {
        id: 'LG-SEED-04',
        memberId: 'm3',
        type: 'earning',
        amount: 2,
        bookingId: BK_DONE_UNRATED,
        offerTitle: offerById.o3.title,
        date: offsetHoursIso(now, -47)
      },
      {
        id: 'LG-SEED-05',
        memberId: 'm2',
        type: 'booking',
        amount: -2,
        bookingId: BK_STARTED,
        offerTitle: offerById.o1.title,
        date: offsetHoursIso(now, -12)
      },
      {
        id: 'LG-SEED-06',
        memberId: 'm3',
        type: 'booking',
        amount: -1,
        bookingId: BK_FULL_1,
        offerTitle: offerById.o14.title,
        date: offsetHoursIso(now, -8)
      },
      {
        id: 'LG-SEED-07',
        memberId: 'm4',
        type: 'booking',
        amount: -1,
        bookingId: BK_FULL_2,
        offerTitle: offerById.o14.title,
        date: offsetHoursIso(now, -7)
      },
      {
        id: 'LG-SEED-08',
        memberId: 'm3',
        type: 'booking',
        amount: -1,
        bookingId: BK_FULL_3,
        offerTitle: offerById.o14.title,
        date: offsetHoursIso(now, -6)
      },
      {
        id: 'LG-SEED-09',
        memberId: 'm2',
        type: 'booking',
        amount: -3,
        bookingId: BK_1H,
        offerTitle: offerById.o9.title,
        date: offsetHoursIso(now, -5)
      },
      {
        id: 'LG-SEED-10',
        memberId: 'm2',
        type: 'booking',
        amount: -4,
        bookingId: BK_6H,
        offerTitle: offerById.o10.title,
        date: offsetHoursIso(now, -4)
      },
      {
        id: 'LG-SEED-11',
        memberId: 'm5',
        type: 'booking',
        amount: -2,
        bookingId: BK_FUTURE_MENTOR,
        offerTitle: offerById.o1.title,
        date: offsetHoursIso(now, -3)
      }
    ];

    return {
      currentMemberId: 'm1',
      members,
      offers,
      bookings,
      ledger
    };
  }

  global.SkillSwapData = {
    createSeedData
  };
})(typeof window !== 'undefined' ? window : globalThis);
