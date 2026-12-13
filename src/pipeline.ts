const BASE_URL = (process.env.SUPRSONIC_BASE_URL || "https://suprsonic.ai").replace(/\/+$/, "");
const API_KEY = process.env.SUPRSONIC_API_KEY || "";

async function post<T = any>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!API_KEY) throw new Error("Set SUPRSONIC_API_KEY first (https://suprsonic.ai/app/api)");
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} HTTP ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

async function run() {
  const query = process.argv[2] || "AI automation agency Austin TX";
  console.log(`1. Querying Google Maps for: ${query}`);
  const maps = await post("/v1/search", { query, mode: "serp", vertical: "maps" });
  const places = (maps.data?.organic_results || []).slice(0, 5);
  for (const place of places) {
    const url = place.website;
    if (!url) continue;
    const domain = new URL(url).hostname.replace(/^www\./, "");
    const [scraped, intel] = await Promise.all([
      post("/v1/scrape", { url, mode: "fast" }).catch(() => null),
      post("/v1/sites/intel", { domain }).catch(() => null),
    ]);
    console.log(JSON.stringify({ name: place.title, domain, chars: scraped?.data?.content?.length || 0, technologies: intel?.data?.technologies?.slice(0, 5) || [] }));
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
