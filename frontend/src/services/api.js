const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function formatApiError(status, data) {
  const rawDetail = data?.detail || data?.message;
  if (status === 404) {
    return 'API endpoint not found (404). Please ensure the latest CampusAI FastAPI backend is running on port 8000.';
  }
  if (status === 422) {
    if (Array.isArray(rawDetail)) {
      const first = rawDetail[0];
      return `Invalid input (${first?.loc?.slice(-1)[0] || 'field'}): ${first?.msg || 'Please check your input.'}`;
    }
    return typeof rawDetail === 'string' ? rawDetail : 'Invalid request input (422).';
  }
  if (status === 429) {
    return typeof rawDetail === 'string'
      ? rawDetail
      : 'AI rate limit reached (429). Please wait a moment and retry.';
  }
  if (status === 401 || status === 403) {
    return typeof rawDetail === 'string'
      ? rawDetail
      : 'AI authentication failed. Please check GEMINI_API_KEY in backend/.env.';
  }
  if (status >= 500) {
    return typeof rawDetail === 'string'
      ? rawDetail
      : `Backend AI service error (${status}). Please try again.`;
  }
  return typeof rawDetail === 'string' ? rawDetail : `Request failed (${status})`;
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      'Cannot connect to the CampusAI backend (port 8000). Please start or restart the FastAPI server.'
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(formatApiError(response.status, data));
  }
  return data;
}

export function checkHealth() {
  return request('/api/health');
}

export function sendChatMessage({
  message,
  history = [],
  context = null,
  mode = 'learn',
  level = 'Beginner',
  document_text = null,
  document_name = null,
}) {
  return request('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      message,
      history,
      context,
      mode,
      level,
      document_text,
      document_name,
    }),
  });
}

export function generateStudyPlan(payload) {
  return request('/api/ai/plan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function extractDocumentFile(file) {
  const url = `${API_BASE}/api/ai/document/extract`;
  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error('Cannot connect to the CampusAI backend (port 8000) to upload document.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(formatApiError(response.status, data));
  }
  return data;
}

export function runDocumentAction(payload) {
  return request('/api/ai/document/action', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function generateQuiz(payload) {
  return request('/api/ai/quiz', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function generateFlashcards(payload) {
  return request('/api/ai/flashcards', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function generateMindMap(payload) {
  return request('/api/ai/mindmap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function generateStudyMaterial(payload) {
  return request('/api/ai/study-material', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
