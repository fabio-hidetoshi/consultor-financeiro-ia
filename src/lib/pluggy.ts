const PLUGGY_API_URL = "https://api.pluggy.ai";

let cachedApiKey: { key: string; expiresAt: number } | null = null;

async function getPluggyApiKey(): Promise<string> {
  if (cachedApiKey && cachedApiKey.expiresAt > Date.now()) {
    return cachedApiKey.key;
  }

  const res = await fetch(`${PLUGGY_API_URL}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      clientId: process.env.PLUGGY_CLIENT_ID,
      clientSecret: process.env.PLUGGY_CLIENT_SECRET,
    }),
  });

  if (!res.ok) {
    throw new Error(`Pluggy auth failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { apiKey: string };
  // Pluggy API keys are valid for 2 hours; refresh a bit early.
  cachedApiKey = { key: data.apiKey, expiresAt: Date.now() + 100 * 60 * 1000 };
  return data.apiKey;
}

export async function createConnectToken(itemId?: string): Promise<string> {
  const apiKey = await getPluggyApiKey();

  const res = await fetch(`${PLUGGY_API_URL}/connect_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-KEY": apiKey },
    body: JSON.stringify(itemId ? { itemId } : {}),
  });

  if (!res.ok) {
    throw new Error(`Pluggy connect_token failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { accessToken: string };
  return data.accessToken;
}

export type PluggyAccount = {
  id: string;
  itemId: string;
  name: string;
  type: string;
  balance: number;
  currencyCode: string;
};

export async function fetchAccounts(itemId: string): Promise<PluggyAccount[]> {
  const apiKey = await getPluggyApiKey();

  const res = await fetch(`${PLUGGY_API_URL}/accounts?itemId=${itemId}`, {
    headers: { "X-API-KEY": apiKey },
  });

  if (!res.ok) {
    throw new Error(`Pluggy accounts fetch failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { results: PluggyAccount[] };
  return data.results;
}

export type PluggyTransaction = {
  id: string;
  accountId: string;
  description: string;
  amount: number;
  date: string;
  category: string | null;
};

export async function fetchTransactions(accountId: string): Promise<PluggyTransaction[]> {
  const apiKey = await getPluggyApiKey();

  const all: PluggyTransaction[] = [];
  let after: string | null = null;

  do {
    const url = new URL(`${PLUGGY_API_URL}/v2/transactions`);
    url.searchParams.set("accountId", accountId);
    if (after) url.searchParams.set("after", after);

    const res = await fetch(url, { headers: { "X-API-KEY": apiKey } });

    if (!res.ok) {
      throw new Error(`Pluggy transactions fetch failed: ${res.status} ${await res.text()}`);
    }

    const data = (await res.json()) as { results: PluggyTransaction[]; next: string | null };
    all.push(...data.results);
    after = data.next ? new URL(data.next, PLUGGY_API_URL).searchParams.get("after") : null;
  } while (after);

  return all;
}
