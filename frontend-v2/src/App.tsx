import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/auth/ProtectedRoute";
import { AppShell } from "@/components/layout/AppShell";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Overview from "@/pages/Overview";
import Documents from "@/pages/Documents";
import Settings from "@/pages/Settings";
import QuizCenter from "@/pages/QuizCenter";
import NotFound from "@/pages/NotFound";
import { FullPageSpinner } from "@/components/layout/FullPageSpinner";

// The workspace includes PDF.js (large), so it is downloaded only when first opened.
const Workspace = lazy(() => import("@/pages/Workspace"));
// The charts library (Recharts) is also big, so Analytics loads on demand too.
const Analytics = lazy(() => import("@/pages/Analytics"));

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
            <Route
              path="workspace/:documentId?"
              element={
                <Suspense fallback={<FullPageSpinner label="Loading workspace" />}>
                  <Workspace />
                </Suspense>
              }
            />
            <Route path="quiz" element={<QuizCenter />} />
            <Route
              path="analytics"
              element={
                <Suspense fallback={<FullPageSpinner label="Loading analytics" />}>
                  <Analytics />
                </Suspense>
              }
            />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
