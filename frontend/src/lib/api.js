const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
console.log("🌍 Backend Base URL:", API_BASE_URL);

export async function apiPost(endpoint, data) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText);
  }
  return res.json();
}

export async function apiGet(endpoint) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText);
    }
  return res.json();
}

export async function apiUpload(endpoint, file, headerRow = 0) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE_URL}${endpoint}?header_row=${headerRow}`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(await res.text());
  return await res.json();
}




