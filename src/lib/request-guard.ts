/**
 * Request checks for a local, login-free app (see middleware.ts).
 *
 * - Host must be this computer. A hostile web page can point its own domain at
 *   127.0.0.1 ("DNS rebinding") and then read the API as if it were same-site;
 *   the Host header still carries that domain, so it is refused here.
 * - Writes must come from the app's own pages. Browsers let any site send a
 *   "simple" cross-site POST (text/plain, no preflight), so writes must be
 *   JSON and, when the browser names an Origin, it must be this app.
 *
 * Pure so it can be unit-tested without Next.js.
 */

export interface RequestFacts {
  method: string;
  host: string | null;
  origin: string | null;
  contentType: string | null;
}

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);

function hostnameOf(host: string): string {
  // "[::1]:3000" → "[::1]", "127.0.0.1:3000" → "127.0.0.1"
  if (host.startsWith("[")) return host.slice(0, host.indexOf("]") + 1).toLowerCase();
  return host.split(":")[0].toLowerCase();
}

/** Null when the request may proceed; otherwise a short reason for the 403. */
export function checkRequest(facts: RequestFacts): string | null {
  const host = facts.host?.trim();
  if (!host || !LOCAL_HOSTNAMES.has(hostnameOf(host))) {
    return "Project Ledger only answers requests addressed to this computer (127.0.0.1).";
  }

  const method = facts.method.toUpperCase();
  if (SAFE_METHODS.has(method)) return null;

  if (facts.origin !== null) {
    let originHost: string | null = null;
    try {
      originHost = new URL(facts.origin).host.toLowerCase();
    } catch {
      originHost = null;
    }
    if (originHost !== host.toLowerCase()) {
      return "Changes can only be made from the Project Ledger window itself.";
    }
  }

  if (BODY_METHODS.has(method)) {
    const type = (facts.contentType ?? "").split(";")[0].trim().toLowerCase();
    if (type !== "application/json") return "Requests that change data must be sent as JSON.";
  }

  return null;
}
