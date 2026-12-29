export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8_000,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function rpcJson<T>(
  url: string,
  body: unknown,
  timeoutMs = 8_000,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const response = await fetchWithTimeout(
    url,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
    timeoutMs,
    fetchImpl,
  );
  if (!response.ok) {
    throw new Error(`RPC ${response.status}`);
  }
  return (await response.json()) as T;
}
