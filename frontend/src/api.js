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

  return data;
}

export function apiGet(url) {
  return apiRequest(url, { method: "GET" });
}

export function apiPost(url, body, isFormData = false) {
  return apiRequest(url, { method: "POST", body, isFormData });
}

export function apiDelete(url) {
  return apiRequest(url, { method: "DELETE" });
}
