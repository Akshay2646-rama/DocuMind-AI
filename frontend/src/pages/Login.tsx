import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthForm } from "@/components/auth/AuthForm";

export default function Login() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue studying your documents."
      footer={
        <>
          New to DocuMind?{" "}
          <Link to="/register" className="font-medium text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <AuthForm mode="login" />
    </AuthLayout>
  );
}
