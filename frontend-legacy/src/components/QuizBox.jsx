import { useState } from "react";
import { generateQuiz, submitQuiz } from "../services/api";
 
const LETTERS = ["A", "B", "C", "D"];
 
function QuizBox({ document, onClose }) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
 
  async function handleGenerate() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await generateQuiz(document.document_id, numQuestions);
      setQuiz(data);
      setAnswers(new Array(data.questions.length).fill(null));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
 
  function chooseAnswer(questionIndex, optionIndex) {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[questionIndex] = optionIndex;
      return copy;
    });
  }
 
  async function handleSubmit() {
    if (answers.includes(null)) {
      setError("Please answer every question first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await submitQuiz(quiz.quiz_id, answers);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
 
  function optionClass(question, optionIndex) {
    if (!result) {
      return answers[question.number - 1] === optionIndex ? "option selected" : "option";
    }
    const r = result.results[question.number - 1];
    if (optionIndex === r.correct_answer) return "option correct";
    if (optionIndex === r.your_answer) return "option wrong";
    return "option";
  }
 
  return (
    <div className="card">
      <div className="chat-header">
        <h2>📝 Quiz on {document.filename}</h2>
        <button className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
 
      {!quiz && (
        <div className="quiz-setup">
          <label>
            Number of questions:{" "}
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
            >
              {[3, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button onClick={handleGenerate} disabled={loading}>
            {loading ? "Creating quiz..." : "Generate Quiz"}
          </button>
        </div>
      )}
 
      {quiz && result && (
        <div className="score">
          You scored {result.score} / {result.total} ({result.percentage}%)
          {result.percentage >= 80 ? " 🎉" : result.percentage >= 50 ? " 👍" : " 📖 Keep revising!"}
        </div>
      )}
 
      {quiz &&
        quiz.questions.map((q) => {
          const r = result ? result.results[q.number - 1] : null;
          return (
            <div key={q.number} className="question">
              <p className="question-text">
                {q.number}. {q.question}
              </p>
              {q.options.map((option, j) => (
                <button
                  key={j}
                  className={optionClass(q, j)}
                  onClick={() => chooseAnswer(q.number - 1, j)}
                  disabled={result !== null}
                >
                  {LETTERS[j]}. {option}
                </button>
              ))}
              {r && (
                <p className="explanation">
                  {r.is_correct ? "✅ Correct." : "❌ Wrong."} {r.explanation}
                  {r.page && ` (Page ${r.page})`}
                </p>
              )}
            </div>
          );
        })}
 
      {error && <p className="error">{error}</p>}
 
      {quiz && !result && (
        <button onClick={handleSubmit} disabled={loading}>
          {loading ? "Checking..." : "Submit Answers"}
        </button>
      )}
 
      {result && (
        <button onClick={() => { setQuiz(null); setResult(null); }}>
          New Quiz
        </button>
      )}
    </div>
  );
}
 
export default QuizBox;
 