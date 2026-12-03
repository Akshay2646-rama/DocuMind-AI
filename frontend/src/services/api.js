const API_URL = "http://127.0.0.1:8000";
 
export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
 
  const response = await fetch(`${API_URL}/documents/upload`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Upload failed");
  return data;
}
 
export async function getDocuments() {
  const response = await fetch(`${API_URL}/documents`);
  if (!response.ok) throw new Error("Could not load documents");
  return response.json();
}
 
export async function deleteDocument(documentId) {
  const response = await fetch(`${API_URL}/documents/${documentId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Could not delete document");
  return response.json();
}
 
export async function askQuestion(documentId, question) {
  const response = await fetch(`${API_URL}/chat/${documentId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Chat failed");
  return data;
}
 
export async function askQuestionStream(documentId, question, onEvent) {
  const response = await fetch(`${API_URL}/chat/${documentId}/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.detail || "Chat failed");
  }
 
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
 
export async function generateQuiz(documentId, numQuestions) {
  const response = await fetch(`${API_URL}/quiz/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ document_id: documentId, num_questions: numQuestions }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Could not create quiz");
  return data;
}
 
export async function submitQuiz(quizId, answers) {
  const response = await fetch(`${API_URL}/quiz/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quiz_id: quizId, answers }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "Could not submit quiz");
  return data;
}
 
export async function getAnalytics() {
  const response = await fetch(`${API_URL}/analytics`);
  if (!response.ok) throw new Error("Could not load analytics");
  return response.json();
}
 