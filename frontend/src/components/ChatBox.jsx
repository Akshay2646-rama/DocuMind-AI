import { useState } from "react";
import { askQuestion } from "../services/api";
 
function ChatBox({ document, onClose }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
 
  async function handleAsk(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
 
    setMessages((prev) => [...prev, { role: "user", text }]);
    setQuestion("");
    setLoading(true);
 
    try {
      const data = await askQuestion(document.document_id, text);
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "error", text: err.message + ". Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }
 
  return (
    <div className="card">
      <div className="chat-header">
        <h2>💬 Chat with {document.filename}</h2>
        <button className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
 
      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="hint">Ask anything about this document.</p>
        )}
        {messages.map((msg, index) => (
          <div key={index} className={`bubble ${msg.role}`}>
            <p>{msg.text}</p>
            {msg.sources && (
              <p className="sources">
                Sources:{" "}
                {[...new Set(msg.sources.map((s) => s.page))]
                  .map((page) => `Page ${page}`)
                  .join(", ")}
              </p>
            )}
          </div>
        ))}
        {loading && <div className="bubble ai">Thinking...</div>}
      </div>
 
      <form className="chat-form" onSubmit={handleAsk}>
        <input
          type="text"
          value={question}
          placeholder="Type your question..."
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          Ask
        </button>
      </form>
    </div>
  );
}
 
export default ChatBox;
 