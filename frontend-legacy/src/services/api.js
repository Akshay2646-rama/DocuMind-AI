const API_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "documind_token";
 
// ---------- Token helpers ----------
 
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
 
function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}
 
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}
 
// Every protected request goes through here: it adds the token,
// and if the server says 401 (token missing/expired) it logs the user out.
async function authFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
 
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 401) {
    logout();
    window.dispatchEvent(new Event("auth-expired"));
    throw new Error("Please log in again");
  }
  return response;
}
 
async function readJson(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || fallbackMessage);
  return data;
}
 
// ---------- Auth ----------
 
async function sendAuth(path, email, password) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await readJson(response, "Something went wrong");
  saveToken(data.token);
  return data.user;
}
 
export function login(email, password) {
  return sendAuth("/auth/login", email, password);
}
 
export function register(email, password) {
  return sendAuth("/auth/register", email, password);
}
 
export async function getMe() {
  const response = await authFetch("/auth/me");
  return readJson(response, "Not logged in");
}
 
// ---------- Documents ----------
 
export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await authFetch("/documents/upload", { method: "POST", body: formData });
  return readJson(response, "Upload failed");
}
 
export async function getDocuments() {
  const response = await authFetch("/documents");
  return readJson(response, "Could not load documents");
}
 
export async function deleteDocument(documentId) {
  const response = await authFetch(`/documents/${documentId}`, { method: "DELETE" });
  return readJson(response, "Could not delete document");
}
 
// ---------- Chat ----------
 
export async function askQuestion(documentId, question) {
  const response = await authFetch(`/chat/${documentId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  return readJson(response, "Chat failed");
}
 
export async function askQuestionStream(documentId, question, onEvent) {
  const response = await authFetch(`/chat/${documentId}/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) await readJson(response, "Chat failed");
 
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
 
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (line.trim()) onEvent(JSON.parse(line));
    }
  }
}
 
// ---------- Quiz ----------
 
export async function generateQuiz(documentId, numQuestions) {
  const response = await authFetch("/quiz/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ document_id: documentId, num_questions: numQuestions }),
  });
  return readJson(response, "Could not create quiz");
}
 
export async function submitQuiz(quizId, answers) {
  const response = await authFetch("/quiz/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quiz_id: quizId, answers }),
  });
  return readJson(response, "Could not submit quiz");
}
 
// ---------- Analytics ----------
 
export async function getAnalytics() {
  const response = await authFetch("/analytics");
  return readJson(response, "Could not load analytics");
}
 