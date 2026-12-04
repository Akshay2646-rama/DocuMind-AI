import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { validateEmail, validatePassword } from "@/lib/validation";
import type { ApiError } from "@/lib/errors";

type Mode = "login" | "register";

interface FieldErrors {
  email?: string | null;
  password?: string | null;
  confirm?: string | null;
}

/** One form for both Login and Register; "mode" decides the API call and fields. */
export function AuthForm({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const mutation = useMutation({
    mutationFn: () => {
      const credentials = { email: email.trim(), password };
      return mode === "login" ? authService.login(credentials) : authService.register(credentials);
    },
    onSuccess: ({ token, user }) => {
      // Clear the password from memory as soon as we have a token.
      setPassword("");
      setConfirm("");
      setSession(token, user);
      toast.success(mode === "login" ? "Welcome back" : "Account created", { description: user.email });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith("/app") ? from : "/app", { replace: true });
    },
    onError: (error: ApiError) => {
      toast.error(mode === "login" ? "Login failed" : "Could not create account", {
        description: error.message,
      });
    },
  });

  function validate(): boolean {
    const next: FieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: mode === "register" && confirm !== password ? "Passwords do not match." : null,
    };
    setErrors(next);
    return !next.email && !next.password && !next.confirm;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (validate()) mutation.mutate();
  }

  const serverError = mutation.error as ApiError | null;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {serverError && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger/10 p-3 text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError.message}</span>
        </div>
      )}

      <Field id="email" label="Email" error={errors.email}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          invalid={Boolean(errors.email)}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </Field>

      <Field
        id="password"
        label="Password"
        error={errors.password}
        hint={mode === "register" ? "8 to 64 characters." : undefined}
      >
        <PasswordInput
          id="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="••••••••"
          value={password}
          invalid={Boolean(errors.password)}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>

      {mode === "register" && (
        <Field id="confirm" label="Confirm password" error={errors.confirm}>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirm}
            invalid={Boolean(errors.confirm)}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
      )}

      <Button type="submit" size="lg" className="mt-2 w-full" loading={mutation.isPending}>
        {mode === "login" ? "Log in" : "Create account"}
      </Button>
    </form>
  );
}

interface FieldProps {
  id: string;
  label: string;
  error?: string | null;
  hint?: string;
  children: React.ReactNode;
}

function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
