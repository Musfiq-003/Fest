const MEMORY_CACHE = new Map();

export async function apiRequest(url, options = {}) {
  const { method = "GET", body = null, isFormData = false } = options;
  const headers = {};
  let finalBody = body;

  if (body && !isFormData && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    finalBody = typeof body === "string" ? body : JSON.stringify(body);
  }

  const res = await fetch(url, {
    method,
    headers,
    body: finalBody,
    credentials: "include",
  });

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/csv")) {
    return { ok: res.ok, status: res.status, text: await res.text() };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      (data && (data.error || data.detail || (Array.isArray(data.errors) ? data.errors.join(" ") : ""))) ||
      `Request failed (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  if (method !== "GET" && method !== "HEAD" && url.includes("/api/manage/")) {
    clearCachedSnapshots();
  }

  return data;
}

export function clearCachedSnapshots() {
  MEMORY_CACHE.clear();
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith("fest_cache:")) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

export function apiGet(url) {
  return apiRequest(url, { method: "GET" });
}

export function getCachedSnapshot(url) {
  if (MEMORY_CACHE.has(url)) {
    return MEMORY_CACHE.get(url);
  }
  try {
    const raw = sessionStorage.getItem(`fest_cache:${url}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.data) {
        MEMORY_CACHE.set(url, parsed.data);
        return parsed.data;
      }
    }
  } catch {
    // ignore sessionStorage errors
  }
  return null;
}

export async function apiGetCached(url) {
  const data = await apiGet(url);
  MEMORY_CACHE.set(url, data);
  try {
    sessionStorage.setItem(`fest_cache:${url}`, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // ignore storage quota errors
  }
  return data;
}

export function apiPost(url, body, isFormData = false) {
  return apiRequest(url, { method: "POST", body, isFormData });
}

export function apiDelete(url) {
  return apiRequest(url, { method: "DELETE" });
}
