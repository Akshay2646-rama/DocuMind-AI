import { useState } from "react";
import { login, register } from "../services/api";
 
function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" or "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
 
  const isLogin = mode === "login";
 
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!isLogin && password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const user = isLogin ? await login(email, password) : await register(email, password);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
 
  return (
    <div className="app">
      <h1>📚 DocuMind AI</h1>
      <p className="tagline">Upload. Understand. Practice. Improve.</p>
 
      <form className="card auth-form" onSubmit={handleSubmit}>
        <h2>{isLogin ? "Log in" : "Create an account"}</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Please wait..." : isLogin ? "Log in" : "Sign up"}
        </button>
        {error && <p className="error">{error}</p>}
 
        <p className="hint">
          {isLogin ? "New here? " : "Already have an account? "}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(isLogin ? "register" : "login");
              setError("");
            }}
          >
            {isLogin ? "Create an account" : "Log in"}
          </button>
        </p>
      </form>
    </div>
  );
}
 
export default Login;
 