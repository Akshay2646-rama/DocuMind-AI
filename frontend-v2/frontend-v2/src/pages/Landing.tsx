import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  FileText,
  Lock,
  MessageSquareQuote,
  Search,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuthStore } from "@/store/authStore";

// Every feature here exists in the backend today. No made-up numbers or claims.
const FEATURES = [
  {
    icon: MessageSquareQuote,
    title: "Answers with page citations",
    text: "Ask anything about your PDF. Answers stream in and cite the exact pages they came from.",
  },
  {
    icon: Search,
    title: "Semantic search",
    text: "Sentence-transformer embeddings and pgvector find passages by meaning, not just keywords.",
  },
  {
    icon: BookOpenCheck,
    title: "AI-generated quizzes",
    text: "Turn any document into a multiple-choice quiz. Grading happens on the server, so answers stay hidden.",
  },
  {
    icon: BarChart3,
    title: "Weak-page analytics",
    text: "See your score trend and the exact pages you keep getting wrong, with suggestions on what to revise.",
  },
  {
    icon: Zap,
    title: "Fast, resilient AI",
    text: "Gemini first, with an automatic Groq fallback and a circuit breaker when Gemini is busy.",
  },
  {
    icon: Lock,
    title: "Private by design",
    text: "JWT login, bcrypt passwords, and every document is scoped to its owner.",
  },
];

const STEPS = [
  { icon: Upload, title: "Upload a PDF", text: "Text is extracted, split into chunks, and embedded." },
  { icon: Sparkles, title: "Ask or get quizzed", text: "Relevant chunks are retrieved and sent to the AI as context." },
  { icon: BarChart3, title: "Track progress", text: "Every quiz attempt feeds your personal analytics." },
];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.4, ease: "easeOut" },
} as const;

export default function Landing() {
  const loggedIn = Boolean(useAuthStore((s) => s.token));

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-lg">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" aria-label="DocuMind AI home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-8 text-muted md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {loggedIn ? (
              <Button asChild size="sm">
                <Link to="/app">Open app <ArrowRight /></Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative bg-hero-glow">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
        <div className="container relative flex flex-col items-center pb-20 pt-20 text-center md:pt-28">
          <motion.div {...fadeUp}>
            <Badge variant="accent" className="mb-6">
              <Sparkles className="size-3" /> Retrieval-augmented generation for your PDFs
            </Badge>
          </motion.div>
          <motion.h1
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.05 }}
            className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl"
          >
            Understand any document.{" "}
            <span className="bg-gradient-to-r from-accent to-fuchsia-400 bg-clip-text text-transparent">
              Remember what matters.
            </span>
          </motion.h1>
          <motion.p
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.1 }}
            className="mt-6 max-w-xl text-base text-muted md:text-lg"
          >
            Chat with your PDFs, get answers with page citations, and test yourself with AI quizzes that show
            exactly which pages to revise.
          </motion.p>
          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.15 }}
            className="mt-10 flex flex-col gap-3 sm:flex-row"
          >
            <Button asChild size="lg">
              <Link to={loggedIn ? "/app" : "/register"}>
                Start studying free <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <a href="#how">See how it works</a>
            </Button>
          </motion.div>

          <motion.div
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: 0.2 }}
            className="mt-16 w-full max-w-4xl"
          >
            <ProductPreview />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container scroll-mt-20 py-24">
        <motion.div {...fadeUp} className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">Everything you need to study a document</h2>
          <p className="mt-4 text-muted">From the first upload to knowing which pages you still need to review.</p>
        </motion.div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.05 }}
              className="group rounded-lg border border-border bg-surface p-6 transition-colors hover:border-accent/40"
            >
              <div className="mb-4 flex size-10 items-center justify-center rounded-md bg-accent/10 text-accent">
                <feature.icon className="size-5" />
              </div>
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{feature.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-border bg-surface/50 py-24">
        <div className="container">
          <motion.h2 {...fadeUp} className="mb-14 text-center text-3xl font-semibold tracking-tight">
            How it works
          </motion.h2>
          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <motion.div key={step.title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-full border border-accent/40 text-xs font-semibold text-accent">
                    {i + 1}
                  </span>
                  <step.icon className="size-5 text-muted" />
                </div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-2 text-muted">{step.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="container py-24">
        <motion.div
          {...fadeUp}
          className="relative overflow-hidden rounded-xl border border-border bg-surface p-10 text-center md:p-16"
        >
          <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden />
          <h2 className="relative text-3xl font-semibold tracking-tight">Ready to study smarter?</h2>
          <p className="relative mt-4 text-muted">Create an account and upload your first PDF.</p>
          <Button asChild size="lg" className="relative mt-8">
            <Link to={loggedIn ? "/app" : "/register"}>
              Get started <ArrowRight />
            </Link>
          </Button>
        </motion.div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="container flex flex-col items-center justify-between gap-4 text-muted sm:flex-row">
          <Logo className="text-foreground" />
          <p className="text-xs">Built with React, FastAPI, PostgreSQL + pgvector, Gemini and Groq.</p>
        </div>
      </footer>
    </div>
  );
}

/** A small, illustrative mock of the AI Workspace, drawn with plain HTML. */
function ProductPreview() {
  return (
    <div className="rounded-xl border border-border bg-surface/80 p-2 shadow-2xl shadow-accent/10 backdrop-blur">
      <div className="flex items-center gap-1.5 px-3 py-2">
        <span className="size-2.5 rounded-full bg-danger/60" />
        <span className="size-2.5 rounded-full bg-warning/60" />
        <span className="size-2.5 rounded-full bg-success/60" />
        <span className="ml-3 text-xs text-muted">AI Workspace</span>
      </div>
      <div className="grid gap-2 text-left md:grid-cols-[1fr_1.1fr]">
        {/* Fake PDF page */}
        <div className="hidden rounded-lg border border-border bg-background p-5 md:block">
          <div className="mb-3 flex items-center gap-2 text-xs text-muted">
            <FileText className="size-3.5" /> Page 12
          </div>
          <div className="space-y-2">
            {[100, 92, 96, 70].map((w, i) => (
              <div key={i} className="h-2 rounded bg-surface-2" style={{ width: `${w}%` }} />
            ))}
            <div className="rounded bg-accent/15 p-1.5 ring-1 ring-accent/40">
              <div className="h-2 w-[88%] rounded bg-accent/40" />
              <div className="mt-1.5 h-2 w-[64%] rounded bg-accent/40" />
            </div>
            {[95, 80, 98, 60].map((w, i) => (
              <div key={i} className="h-2 rounded bg-surface-2" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
        {/* Fake chat */}
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4">
          <div className="ml-auto max-w-[80%] rounded-lg rounded-br-sm bg-accent px-3 py-2 text-accent-foreground">
            What is the main idea of chapter 2?
          </div>
          <div className="max-w-[90%] rounded-lg rounded-bl-sm border border-border bg-surface px-3 py-2 leading-relaxed">
            The chapter argues that small habits compound over time, so tiny daily improvements lead to large
            results.
            <div className="mt-2 flex gap-1.5">
              <Badge variant="accent">Page 12</Badge>
              <Badge variant="accent">Page 14</Badge>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-muted">
            Ask a question about this document…
          </div>
        </div>
      </div>
    </div>
  );
}
