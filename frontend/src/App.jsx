import { useEffect, useState } from "react";
import { deleteDocument, getDocuments, uploadDocument } from "./services/api";
import ChatBox from "./components/ChatBox";
import QuizBox from "./components/QuizBox";
import Dashboard from "./components/Dashboard";
import "./App.css";
 
function App() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatDoc, setChatDoc] = useState(null);
  const [quizDoc, setQuizDoc] = useState(null);
  const [showDashboard, setShowDashboard] = useState(false);
 
  function openChat(doc) {
    setQuizDoc(null);
    setChatDoc(doc);
  }
 
  function openQuiz(doc) {
    setChatDoc(null);
    setQuizDoc(doc);
  }
 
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
      if (quizDoc && quizDoc.document_id === documentId) setQuizDoc(null);
      loadDocuments();
    } catch (err) {
      setError(err.message);
    }
  }
 
  return (
    <div className="app">
      <h1>📚 DocuMind AI</h1>
      <p className="tagline">Upload. Understand. Practice. Improve.</p>
      <button onClick={() => setShowDashboard(!showDashboard)}>
        {showDashboard ? "Hide Progress" : "📊 My Progress"}
      </button>
 
      {showDashboard && <Dashboard onClose={() => setShowDashboard(false)} />}
 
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
                  <button onClick={() => openChat(doc)}>Chat</button>
                  <button onClick={() => openQuiz(doc)}>Quiz</button>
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
 
      {quizDoc && (
        <QuizBox document={quizDoc} onClose={() => setQuizDoc(null)} />
      )}
    </div>
  );
}
 
export default App;
 