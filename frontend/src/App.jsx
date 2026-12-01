import { useEffect, useState } from "react";
import { deleteDocument, getDocuments, uploadDocument } from "./services/api";
import ChatBox from "./components/ChatBox";
import "./App.css";
 
function App() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatDoc, setChatDoc] = useState(null);
 
  async function loadDocuments() {
    try {
      const data = await getDocuments();
      setDocuments(data.documents);
    } catch {
      setError("Cannot reach the backend. Is uvicorn running?");
    }
  }
 
  useEffect(() => {
    loadDocuments();
  }, []);
 
  async function handleUpload(event) {
    event.preventDefault();
    if (!file) {
      setError("Please choose a PDF first");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const data = await uploadDocument(file);
      setMessage(`Uploaded ${data.filename} (${data.page_count} pages)`);
      setFile(null);
      event.target.reset();
      loadDocuments();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
 
  async function handleDelete(documentId) {
    try {
      await deleteDocument(documentId);
      if (chatDoc && chatDoc.document_id === documentId) setChatDoc(null);
      loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  }
 
  return (
    <div className="app">
      <h1>📚 DocuMind AI</h1>
      <p className="tagline">Upload. Understand. Practice. Improve.</p>
 
      <form className="card" onSubmit={handleUpload}>
        <h2>Upload a PDF</h2>
        <input
          type="file"
          accept=".pdf"
          onChange={(e) => setFile(e.target.files[0])}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Uploading..." : "Upload"}
        </button>
        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}
      </form>
 
      <div className="card">
        <h2>My Documents ({documents.length})</h2>
        {documents.length === 0 ? (
          <p>No documents yet. Upload one above!</p>
        ) : (
          <ul className="doc-list">
            {documents.map((doc) => (
              <li key={doc.document_id}>
                <span>
                  📄 {doc.filename} · {doc.page_count} pages
                </span>
                <div className="actions">
                  <button onClick={() => setChatDoc(doc)}>Chat</button>
                  <button
                    className="delete"
                    onClick={() => handleDelete(doc.document_id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
 
      {chatDoc && (
        <ChatBox document={chatDoc} onClose={() => setChatDoc(null)} />
      )}
    </div>
  );
}
 
export default App;
 