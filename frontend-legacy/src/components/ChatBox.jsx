import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { askQuestionStream } from "../services/api";
 
function ChatBox({ document, onClose }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
 
  // Change only the last message in the list (the AI answer being written)
  function updateLastMessage(change) {
    setMessages((prev) => {
      const copy = [...prev];
      copy[copy.length - 1] = change(copy[copy.length - 1]);
      return copy;
    });
  }
 
  async function handleAsk(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
 
    // Add the question and an empty AI answer that we will fill in
    setMessages((prev) => [
      ...prev,
      { role: "user", text },
      { role: "ai", text: "", sources: null },
    ]);
    setQuestion("");
    setLoading(true);
 
    try {
      await askQuestionStream(document.document_id, text, (data) => {
        if (data.type === "sources") {
          updateLastMessage((msg) => ({ ...msg, sources: data.sources }));
        } else if (data.type === "token") {
          updateLastMessage((msg) => ({ ...msg, text: msg.text + data.text }));
        } else if (data.type === "error") {
          throw new Error(data.message);
        }
      });
    } catch (err) {
      updateLastMessage((msg) =>
        msg.text ? msg : { role: "error", text: err.message }
      );
    } finally {
      setLoading(false);
    }
  }
 
  const lastMessage = messages[messages.length - 1];
  const waitingForFirstWords = loading && lastMessage && lastMessage.text === "";
 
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
        {messages.map((msg, index) =>
          msg.text === "" ? null : (
            <div key={index} className={`bubble ${msg.role}`}>
              {msg.role === "ai" ? (
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              ) : (
                <p>{msg.text}</p>
              )}
              {msg.sources && (
                <p className="sources">
                  Sources:{" "}
                  {[...new Set(msg.sources.map((s) => s.page))]
                    .map((page) => `Page ${page}`)
                    .join(", ")}
                </p>
              )}
            </div>
          )
        )}
        {waitingForFirstWords && <div className="bubble ai">Thinking...</div>}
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
 