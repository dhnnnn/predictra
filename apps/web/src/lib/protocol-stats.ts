/**
 * Public catalogue rules shared by the home page and /markets.
 *
 * Events are only listed while they are still tradeable and have a pool.
 * The seeded demo events whose question dates are already in the past (and
 * the creator event whose end time no longer matches its question) stay
 * reachable by direct link, but they are not part of the headline catalogue.
 */
/**
 * Events that stay reachable by direct link but are not part of the headline
 * catalogue. The contract was redeployed (v5), so event ids restarted at 1:
 * id 1 is the internal cancel-feature smoke test. Everything else —
 * including fresh creator events that have not received a deposit yet —
 * is listed.
 */
export const HIDDEN_EVENT_IDS = new Set([1]);

export interface EventLike {
  id: number;
  endTime: number;
  totalYes: number;
  totalNo: number;
  /** Optional settlement status — closed markets stay listed but readonly. */
  status?: string;
}

export interface ProtocolStats {
  activeMarkets: number;
  hedgingCount: number;
  eventCount: number;
  tvl: number;
}

export function isListableEvent(event: EventLike, now: number): boolean {
  if (HIDDEN_EVENT_IDS.has(event.id)) return false;
  // Closed markets (resolved / refunded) stay visible as readonly records.
  if (event.status && event.status !== "Open") return true;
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
