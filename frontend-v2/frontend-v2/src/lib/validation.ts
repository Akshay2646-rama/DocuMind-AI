// Same rules as the backend (Pydantic Field limits), so users see problems
// before a request is sent. The backend still checks everything again.

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Email is required.";
  if (value.length < 3 || value.length > 254) return "Email must be 3 to 254 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 64) return "Password must be at most 64 characters.";
  return null;
}
