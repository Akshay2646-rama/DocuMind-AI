import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthForm } from "@/components/auth/AuthForm";

export default function Register() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Upload PDFs, chat with them, and quiz yourself."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <AuthForm mode="register" />
    </AuthLayout>
  );
}
