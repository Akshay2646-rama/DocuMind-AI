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
 