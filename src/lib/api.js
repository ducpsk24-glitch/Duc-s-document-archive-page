/* API client talking to the FastAPI bridge backend */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { detail: text };
    }
  }

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.message ||
      payload?.error ||
      `Yêu cầu thất bại (HTTP ${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function fetchFiles() {
  const data = await request('/api/files');
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.files) ? data.files : [];
}

export async function scanNewFiles() {
  const data = await request('/api/scan');
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.files) ? data.files : [];
}

export async function submitFileDecision({
  id,
  decision,
  adminToken,
  password,
  file,
}) {
  const body = { id, decision, adminToken };
  if (decision === 'approve' && password) {
    body.password = password;
  }
  if (file) {
    body.name = file.name || '';
    body.extension = file.extension || '';
    body.type = file.type || '';
    body.mimeType = file.mimeType || '';
    body.size = file.size ?? '';
    body.updatedAt = file.updatedAt || '';
    body.viewUrl = file.viewUrl || '';
    body.downloadUrl = file.downloadUrl || '';
  }
  return request('/api/files/decision', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function setFilePassword(fileId, adminToken, password) {
  return request(`/api/files/${encodeURIComponent(fileId)}/password`, {
    method: 'POST',
    body: JSON.stringify({ adminToken, password: password || '' }),
  });
}

export async function unlockFile(fileId, password) {
  return request(`/api/files/${encodeURIComponent(fileId)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function removeFile(fileId, adminToken) {
  return request(`/api/files/${encodeURIComponent(fileId)}/remove`, {
    method: 'POST',
    body: JSON.stringify({ adminToken }),
  });
}
