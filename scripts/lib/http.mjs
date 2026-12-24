// Requests of the monthly jobs. Kept apart from the scripts so it can be tested.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * The answer of an address as text or JSON, tried up to three times. Every try has a time limit: without one, fetch
 * waits five minutes for a server that does not answer, and three tries used up the whole time of the step.
 */
export async function get(url, as = 'text', { userAgent = 'athena', timeout = 30000, pause = 2000, fetchImpl = fetch } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchImpl(url, { headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(timeout) });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      return as === 'json' ? await res.json() : await res.text();
    } catch (e) {
      // a rejected query (4xx other than 429) will not succeed on a retry
      if (attempt === 2 || (e.status >= 400 && e.status < 500 && e.status !== 429)) throw e;
      await sleep(pause * 2 ** attempt);
    }
  }
}
