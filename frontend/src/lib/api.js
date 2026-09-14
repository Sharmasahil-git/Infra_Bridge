const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function fetchProjects() {
  const res = await fetch(`${API_BASE_URL}/api/projects/`, {
    headers: { "Accept": "application/json" }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to fetch projects");
  }
  return res.json();
}

export async function createProject(name, description = "") {
  const res = await fetch(`${API_BASE_URL}/api/projects/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify({ name, description })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to create project");
  }
  return res.json();
}

export async function updateProject(projectId, name, description = "") {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify({ name, description })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to update project");
  }
  return res.json();
}

export async function deleteProject(projectId) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: "DELETE"
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to delete project");
  }
  return res.json();
}

export async function checkBaselineStatus(projectId) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/baseline/status`, {
    headers: { "Accept": "application/json" }
  });
  if (!res.ok) {
    if (res.status === 404) return { has_baseline: false };
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to check baseline status");
  }
  return res.json();
}

export async function analyzeScheduleFile(projectId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/baseline/analyze`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to analyze schedule file");
  }
  return res.json();
}

export async function uploadBaseline(projectId, file) {
  const formData = new FormData();
  formData.append("file", file);
  
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/baseline/upload`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData
  });
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to upload baseline");
  }
  return res.json();
}

export async function extractProgressFromText(projectId, text) {
  const res = await fetch(`${API_BASE_URL}/api/extraction/extract/${projectId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ text, source: "chat" })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to extract progress from chat");
  }
  return res.json();
}

export async function extractProgressFromFile(projectId, file) {
  const formData = new FormData();
  formData.append("file", file);
  
  const res = await fetch(`${API_BASE_URL}/api/extraction/extract/${projectId}/file`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData
  });
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to extract progress");
  }
  return res.json();
}

export async function extractProgressFromAudio(projectId, audioBlob) {
  const formData = new FormData();
  formData.append("file", audioBlob, "voice_note.webm");
  
  const res = await fetch(`${API_BASE_URL}/api/extraction/extract/${projectId}/audio`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData
  });
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to extract progress from audio");
  }
  return res.json();
}

export async function saveBulkProgress(projectId, updates) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/progress/bulk`, {
    method: "POST",
    headers: { 
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(updates)
  });
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to save progress updates");
  }
  return res.json();
}

export async function importBaseline(projectId, file, mappingConfig, saveTemplateName = null) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mapping_json", JSON.stringify(mappingConfig));
  if (saveTemplateName) {
    formData.append("save_template_name", saveTemplateName);
  }

  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/baseline/import`, {
    method: "POST",
    body: formData
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to import schedule");
  }
  return res.json();
}

export async function fetchActivities(projectId) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/activities`, {
    headers: { "Accept": "application/json" }
  });
  if (!res.ok) {
    if (res.status === 404) return {};
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to fetch activities");
  }
  return res.json();
}

export async function createActivity(projectId, activityData) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/activities`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(activityData)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to create activity");
  }
  return res.json();
}

export async function updateActivity(projectId, activityId, activityData) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/activities/${activityId}`, {
    method: "PUT",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(activityData)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to update activity");
  }
  return res.json();
}

export async function fetchHistoricalInsights(projectId, query) {
  const res = await fetch(`${API_BASE_URL}/api/projects/${projectId}/insights`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to fetch insights");
  }
  return res.json();
}

export async function fetchRiskAnalysis(projectId, discipline) {
  const url = new URL(`${API_BASE_URL}/api/projects/${projectId}/risk-analysis`);
  if (discipline) {
    url.searchParams.append("discipline", discipline);
  }
  const res = await fetch(url, {
    method: "GET",
    headers: { "Accept": "application/json" }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Failed to fetch risk analysis");
  }
  return res.json();
}
