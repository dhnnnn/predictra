/**
 * Public catalogue rules shared by the home page and /markets.
 *
 * Events are only listed while they are still tradeable and have a pool.
 * The seeded demo events whose question dates are already in the past (and
 * the creator event whose end time no longer matches its question) stay
 * reachable by direct link, but they are not part of the headline catalogue.
 */
/**
 * Seeded demo events whose question dates are already in the past, plus the
 * two superseded Prabowo events, stay reachable by direct link but are not
 * part of the headline catalogue. Everything else — including fresh
 * creator events that have not received a deposit yet — is listed.
 */
export const HIDDEN_EVENT_IDS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

export interface EventLike {
  id: number;
  endTime: number;
  totalYes: number;
  totalNo: number;
}

export interface ProtocolStats {
  activeMarkets: number;
  hedgingCount: number;
  eventCount: number;
  tvl: number;
}

export function isListableEvent(event: EventLike, now: number): boolean {
  if (HIDDEN_EVENT_IDS.has(event.id)) return false;
  return event.endTime * 1000 > now;
}

export function computeProtocolStats(
  markets: Array<{ totalYes: number; totalNo: number }>,
  events: EventLike[],
  now = Date.now()
): ProtocolStats {
  const listable = events.filter((e) => isListableEvent(e, now));
  const tvl =
    markets.reduce((acc, m) => acc + m.totalYes + m.totalNo, 0) +
    listable.reduce((acc, e) => acc + e.totalYes + e.totalNo, 0);
  return {
    activeMarkets: markets.length + listable.length,
    hedgingCount: markets.length,
    eventCount: listable.length,
    tvl,
  };
}
