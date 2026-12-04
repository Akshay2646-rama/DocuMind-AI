import { useEffect, useState } from "react";
import { getAnalytics } from "../services/api";
 
function Dashboard({ onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
 
  async function load() {
    setError("");
    try {
      setData(await getAnalytics());
    } catch (err) {
      setError(err.message);
    }
  }
 
  useEffect(() => {
    load();
  }, []);
 
  return (
    <div className="card">
      <div className="chat-header">
        <h2>📊 My Progress</h2>
        <div className="actions">
          <button className="secondary" onClick={load}>Refresh</button>
          <button className="secondary" onClick={onClose}>Close</button>
        </div>
      </div>
 
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="hint">Loading...</p>}
 
      {data && (
        <>
          <div className="stats">
            <div className="stat">
              <span className="stat-value">{data.summary.quizzes_taken}</span>
              <span className="stat-label">Quizzes taken</span>
            </div>
            <div className="stat">
              <span className="stat-value">{data.summary.average_score}%</span>
              <span className="stat-label">Average score</span>
            </div>
            <div className="stat">
              <span className="stat-value">{data.summary.best_score}%</span>
              <span className="stat-label">Best score</span>
            </div>
          </div>
 
          {data.recent_attempts.length > 0 && (
            <>
              <h3>Recent scores</h3>
              <div className="bar-chart">
                {data.recent_attempts.map((attempt, index) => (
                  <div key={index} className="bar-column" title={attempt.filename}>
                    <span className="bar-label">{attempt.percentage}%</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${attempt.percentage}%` }}
                      />
                    </div>
                    <span className="bar-date">
                      {new Date(attempt.date).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
 
          {data.weak_pages.length > 0 && (
            <>
              <h3>Pages to revise</h3>
              <ul className="weak-list">
                {data.weak_pages.map((w, index) => (
                  <li key={index}>
                    Page {w.page} · {w.filename}
                    <span className="weak-count">
                      wrong {w.wrong} of {w.asked}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
 
          <h3>Suggestions</h3>
          <ul className="suggestions">
            {data.suggestions.map((tip, index) => (
              <li key={index}>💡 {tip}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
 
export default Dashboard;
 