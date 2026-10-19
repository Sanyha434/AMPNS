/** Accept only https LinkedIn job posting URLs (not company pages or other hosts). */
export function isValidLinkedInJobUrl(raw: string): boolean {
  try {
    const url = new URL(String(raw || "").trim());
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host !== "linkedin.com" && !host.endsWith(".linkedin.com")) return false;
    return url.pathname.toLowerCase().includes("/jobs/");
  } catch {
    return false;
  }
}

export function normalizeLinkedInJobUrl(raw: string): string {
  return String(raw || "").trim();
}
