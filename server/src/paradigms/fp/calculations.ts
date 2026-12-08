/**
 * FUNCTIONAL PROGRAMMING (FP) PARADIGM — Pure Calculations & Immutable Transformations
 *
 * All functions in this module are pure:
 * - Zero side effects, zero database or I/O calls, zero mutation of input arrays/objects.
 * - Deterministic outputs given identical inputs, making unit testing exact.
 */

export interface QueueSlotInput {
  id: string;
  userId: string;
  status: string;
  joinedAt: Date | string;
  startedAt?: Date | string | null;
}

export interface PositionedQueueItem<T> {
  item: T;
  position: number;
  estimatedWaitMinutes: number;
}

/** Pure function: assigns deterministic FIFO positions & wait estimates without mutating inputs. */
export const computeQueuePositions = <T extends QueueSlotInput>(
  entries: readonly T[],
  cycleMinutes: number,
  now: Date = new Date(),
): readonly PositionedQueueItem<T>[] => {
  const activeOrWaiting = entries
    .filter((e) => e.status === 'ACTIVE' || e.status === 'WAITING')
    .slice()
    .sort((a, b) => {
      if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1;
      if (b.status === 'ACTIVE' && a.status !== 'ACTIVE') return 1;
      return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
    });

  const activeEntry = activeOrWaiting.find((e) => e.status === 'ACTIVE');
  const activeElapsedMin = activeEntry?.startedAt
    ? Math.max(0, Math.floor((now.getTime() - new Date(activeEntry.startedAt).getTime()) / 60000))
    : 0;
  const activeRemainingMin = activeEntry ? Math.max(1, cycleMinutes - activeElapsedMin) : 0;

  return activeOrWaiting.map((item, idx) => {
    const position = idx + 1;
    let estimatedWaitMinutes = 0;
    if (item.status === 'ACTIVE') {
      estimatedWaitMinutes = 0;
    } else if (activeEntry) {
      estimatedWaitMinutes = activeRemainingMin + Math.max(0, idx - 1) * cycleMinutes;
    } else {
      estimatedWaitMinutes = idx * cycleMinutes;
    }
    return { item, position, estimatedWaitMinutes };
  });
};

export const estimateQueueWaitMinutes = (
  waitingAheadCount: number,
  cycleMinutes: number,
  activeRemainingMinutes = 0,
): number => {
  if (waitingAheadCount <= 0 && activeRemainingMinutes <= 0) return 0;
  return Math.max(0, activeRemainingMinutes + Math.max(0, waitingAheadCount - (activeRemainingMinutes > 0 ? 1 : 0)) * cycleMinutes);
};

/** Pure function: calculates facility utilization % from booked hours vs available operating hours. */
export const calculateFacilityUtilization = (
  bookings: readonly { startHour: number; endHour: number; status: string }[],
  openHour: number,
  closeHour: number,
  daysObserved = 1,
): number => {
  const dailyHours = Math.max(1, closeHour - openHour);
  const totalCapacityHours = dailyHours * Math.max(1, daysObserved);
  const bookedHours = bookings
    .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
    .reduce((acc, b) => acc + Math.max(0, b.endHour - b.startHour), 0);
  return Math.min(100, Math.round((bookedHours / totalCapacityHours) * 1000) / 10);
};

export interface ComplaintStatsSummary {
  total: number;
  openCount: number;
  resolvedCount: number;
  escalatedCount: number;
  avgResolutionHours: number;
  byCategory: Record<string, number>;
}

/** Pure function: aggregates complaint metrics using reduce/map without mutating records. */
export const computeComplaintStats = (
  complaints: readonly {
    status: string;
    category: string;
    escalated: boolean;
    createdAt: Date | string;
    resolvedAt?: Date | string | null;
  }[],
): ComplaintStatsSummary => {
  const resolvedWithTime = complaints.filter((c) => c.status === 'RESOLVED' && c.resolvedAt);
  const totalHours = resolvedWithTime.reduce((sum, c) => {
    const start = new Date(c.createdAt).getTime();
    const end = new Date(c.resolvedAt!).getTime();
    return sum + Math.max(0, (end - start) / 3600000);
  }, 0);

  const byCategory = complaints.reduce<Record<string, number>>((acc, c) => {
    return { ...acc, [c.category]: (acc[c.category] ?? 0) + 1 };
  }, {});

  return {
    total: complaints.length,
    openCount: complaints.filter((c) => c.status !== 'RESOLVED').length,
    resolvedCount: complaints.filter((c) => c.status === 'RESOLVED').length,
    escalatedCount: complaints.filter((c) => c.escalated || c.status === 'ESCALATED').length,
    avgResolutionHours:
      resolvedWithTime.length > 0 ? Math.round((totalHours / resolvedWithTime.length) * 10) / 10 : 0,
    byCategory,
  };
};

export interface SustainabilityScoreBreakdown {
  score: number;
  waterChangePct: number;
  electricityChangePct: number;
  ecoReportsResolvedBonus: number;
  challengeParticipationBonus: number;
  formulaDescription: string;
}

/**
 * Pure function: calculates StaySphere GreenHostel Sustainability Score (0-100).
 * Formula:
 *   Base = 65
 *   + Water Savings Bonus = clamp((baselineWater - currentWater) / baselineWater * 100, -15, +15)
 *   + Electricity Savings Bonus = clamp((baselineElec - currentElec) / baselineElec * 100, -15, +15)
 *   + Eco Reports Bonus = min(10, resolvedEcoReports * 2)
 *   + Challenge Participation Bonus = min(10, challengeParticipants * 1.5)
 */
export const calculateSustainabilityScore = (params: {
  baselineWater: number;
  currentWater: number;
  baselineElectricity: number;
  currentElectricity: number;
  resolvedEcoReports: number;
  challengeParticipants: number;
}): SustainabilityScoreBreakdown => {
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const waterChangePct =
    params.baselineWater > 0
      ? Math.round(((params.baselineWater - params.currentWater) / params.baselineWater) * 1000) / 10
      : 0;
  const electricityChangePct =
    params.baselineElectricity > 0
      ? Math.round(((params.baselineElectricity - params.currentElectricity) / params.baselineElectricity) * 1000) / 10
      : 0;

  const waterBonus = clamp(waterChangePct, -15, 15);
  const elecBonus = clamp(electricityChangePct, -15, 15);
  const ecoReportsResolvedBonus = Math.min(10, params.resolvedEcoReports * 2);
  const challengeParticipationBonus = Math.min(10, Math.round(params.challengeParticipants * 1.5));

  const rawScore = 65 + waterBonus + elecBonus + ecoReportsResolvedBonus + challengeParticipationBonus;
  return {
    score: Math.round(clamp(rawScore, 0, 100)),
    waterChangePct,
    electricityChangePct,
    ecoReportsResolvedBonus,
    challengeParticipationBonus,
    formulaDescription:
      'Score = clamp(65 + WaterSavingsBonus(±15) + ElectricitySavingsBonus(±15) + min(10, ResolvedEcoReports*2) + min(10, ChallengeParticipants*1.5), 0, 100)',
  };
};

/** Pure function: Lost & Found suggestion scorer comparing opposite-type items (LOST vs FOUND). */
export const computeLostFoundMatchScore = (
  a: { type: string; category: string; title: string; description: string; location: string; itemDate: string },
  b: { type: string; category: string; title: string; description: string; location: string; itemDate: string },
): number => {
  if (a.type === b.type) return 0;
  let score = 0;
  if (a.category === b.category) score += 35;
  if (a.location.toLowerCase() === b.location.toLowerCase()) score += 25;
  else if (
    a.location.toLowerCase().includes(b.location.toLowerCase().split(' ')[0] ?? '') ||
    b.location.toLowerCase().includes(a.location.toLowerCase().split(' ')[0] ?? '')
  ) {
    score += 12;
  }

  const tokenize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2),
    );

  const tokensA = tokenize(`${a.title} ${a.description}`);
  const tokensB = tokenize(`${b.title} ${b.description}`);
  const overlap = [...tokensA].filter((t) => tokensB.has(t)).length;
  score += Math.min(30, overlap * 10);

  const dayDiff = Math.abs(
    (new Date(a.itemDate).getTime() - new Date(b.itemDate).getTime()) / 86400000,
  );
  if (!Number.isNaN(dayDiff) && dayDiff <= 3) score += 10;

  return Math.min(100, score);
};

/** Pure function: estimates meal demand strictly from aggregate historical attendance counts. */
export const estimateMealDemand = (
  historicalDailyCounts: readonly number[],
  totalActiveResidents: number,
): { estimatedServings: number; attendanceRatePct: number; sampleDays: number; isEstimate: true } => {
  if (historicalDailyCounts.length === 0 || totalActiveResidents <= 0) {
    return {
      estimatedServings: 0,
      attendanceRatePct: 0,
      sampleDays: 0,
      isEstimate: true,
    };
  }
  const avgCount = historicalDailyCounts.reduce((a, b) => a + b, 0) / historicalDailyCounts.length;
  const rate = Math.min(100, Math.round((avgCount / totalActiveResidents) * 1000) / 10);
  return {
    estimatedServings: Math.round(avgCount),
    attendanceRatePct: rate,
    sampleDays: historicalDailyCounts.length,
    isEstimate: true,
  };
};

/** Pure generic filter & sort helper. */
export const filterAndSortRecords = <T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
  comparator?: (a: T, b: T) => number,
): readonly T[] => {
  const filtered = items.filter(predicate);
  return comparator ? [...filtered].sort(comparator) : filtered;
};
