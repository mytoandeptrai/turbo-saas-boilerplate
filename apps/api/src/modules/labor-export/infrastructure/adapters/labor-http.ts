const FETCH_TIMEOUT_MS = 60_000
const USER_AGENT = 'Mozilla/5.0 (compatible; ScholarshipIntelligenceBot/1.0)'

/** Downloads one of the catalogued source URLs; these are fixed, never user input. */
export async function fetchSource(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  return response
}
