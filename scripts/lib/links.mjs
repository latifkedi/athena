// Decides what an answer from a source link means. Kept apart from check-links.mjs so it can be tested.

/** 401/403/429/503 usually mean that a bot is refused or slowed down, not that the page is gone. */
const REFUSED = [401, 403, 429, 503];

export const answered = (code) => typeof code === 'number' && code >= 200 && code < 400;

/** Asking again at once would not help: the server slows us down or is slow itself. Neither is reported (see judge). */
const NO_RETRY = [429, 503, 'TimeoutError'];

/** Many servers answer HEAD with an error although the page is there, so a bad answer is retried with GET. */
export async function probe(url, { fetchImpl = fetch, userAgent = 'athena-linkcheck', timeout = 25000 } = {}) {
  let last = { code: 'unknown' };
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetchImpl(url, {
        method,
        redirect: 'follow',
        headers: { 'User-Agent': userAgent, Accept: 'text/html,application/xhtml+xml,*/*' },
        signal: AbortSignal.timeout(timeout),
      });
      res.body?.cancel?.().catch(() => {}); // only the status is needed
      last = { code: res.status };
      if (answered(res.status)) return last;
    } catch (e) {
      last = { code: e.cause?.code ?? e.name, network: true };
    }
    if (NO_RETRY.includes(last.code)) return last;
  }
  return last;
}

/**
 * The record to store for a link, or null when there is nothing to report. `show` puts the
 * "not responding" note on the site: the page is gone, or the link failed in two runs in a row.
 */
export function judge(result, before, today) {
  const { code, network } = result;
  const gone = code === 404 || code === 410 || code === 'ENOTFOUND';
  const serverError = typeof code === 'number' && code >= 500 && !REFUSED.includes(code);
  // a slow answer is not reported; a server that cannot even be connected to is
  const failing = gone || serverError || (network && code !== 'TimeoutError');
  if (!failing) return null;
  const count = (before?.count ?? 0) + 1;
  return { code, since: before?.since ?? today, seen: today, count, show: gone || count >= 2 };
}
