import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : "/api",
  timeout: 60000,
});

// ---- Settings ----
export async function loadSettings() {
  const res = await api.get("/settings");
  return res.data;
}

export async function saveSettings(settings: {
  jira: {
    projectKey: string;
    email: string;
    apiToken: string;
    baseUrl: string;
    issueType: string;
  };
  groq: { apiKey: string };
}) {
  const res = await api.post("/settings", settings);
  return res.data;
}

export async function testJiraConnection(params: {
  baseUrl: string;
  email: string;
  apiToken: string;
}) {
  const res = await api.post("/settings/test-jira", params);
  return res.data;
}

export async function testGroqConnection(params: { apiKey: string }) {
  const res = await api.post("/settings/test-groq", params);
  return res.data;
}

// ---- Analyze ----
export async function analyzeAndPush(file: File, additionalNotes: string) {
  const formData = new FormData();
  formData.append("screenshot", file);
  formData.append("additionalNotes", additionalNotes);

  const res = await api.post("/analyze", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000, // 2min for AI + Jira
  });
  return res.data;
}
