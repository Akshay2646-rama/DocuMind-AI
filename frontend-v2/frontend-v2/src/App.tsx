import { BrowserRouter, Route, Routes } from "react-router-dom";
import { BarChart3, BookOpenCheck, Sparkles } from "lucide-react";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/auth/ProtectedRoute";
import { AppShell } from "@/components/layout/AppShell";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Overview from "@/pages/Overview";
import Documents from "@/pages/Documents";
import Settings from "@/pages/Settings";
import ComingSoon from "@/pages/ComingSoon";
import NotFound from "@/pages/NotFound";

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Landing />} />

        {/* Only for logged-out users */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Everything under /app needs a valid token and uses the sidebar layout */}
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Overview />} />
            <Route path="documents" element={<Documents />} />
            <Route path="workspace/:documentId?" element={<ComingSoon title="AI Workspace" phase="Phase F3" icon={Sparkles} />} />
            <Route path="quiz" element={<ComingSoon title="Quiz Center" phase="Phase F4" icon={BookOpenCheck} />} />
            <Route path="analytics" element={<ComingSoon title="Analytics" phase="Phase F5" icon={BarChart3} />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
