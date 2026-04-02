import Link from "next/link";
import {
  Mic,
  Wand2,
  Music,
  Globe,
  ArrowRight,
  Check,
  Mic2,
  Zap,
  Shield,
  ChevronRight,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, PLANS } from "@/lib/constants";

const FEATURES = [
  {
    icon: Mic,
    title: "Voice Cloning",
    description:
      "Clone any voice from a short audio sample. Works in 11 languages with professional-grade quality.",
    gradient: "from-violet-500 to-purple-600",
  },
  {
    icon: Wand2,
    title: "Voice Design",
    description:
      "Create unique voices from text descriptions. Choose from 9 base speakers and customize to your needs.",
    gradient: "from-purple-500 to-pink-600",
  },
  {
    icon: Music,
    title: "Audio Playground",
    description:
      "Free audio editing tools. Trim, convert, add effects — no account required. Process files instantly.",
    gradient: "from-pink-500 to-rose-600",
  },
];

const FLAG_EMOJI: Record<string, string> = {
  FR: "\u{1F1EB}\u{1F1F7}",
  GB: "\u{1F1EC}\u{1F1E7}",
  IT: "\u{1F1EE}\u{1F1F9}",
  ES: "\u{1F1EA}\u{1F1F8}",
  DE: "\u{1F1E9}\u{1F1EA}",
  PT: "\u{1F1F5}\u{1F1F9}",
  RU: "\u{1F1F7}\u{1F1FA}",
  JP: "\u{1F1EF}\u{1F1F5}",
  KR: "\u{1F1F0}\u{1F1F7}",
  SA: "\u{1F1F8}\u{1F1E6}",
  CN: "\u{1F1E8}\u{1F1F3}",
};

export default function LandingPage() {
  const plans = Object.entries(PLANS);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* ---- HEADER ---- */}
      <header className="sticky top-0 z-50 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-wide">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600">
              <Mic2 className="h-4 w-4 text-white" />
            </div>
            <span className="text-violet-400">NicheVoice</span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-zinc-400 transition hover:text-zinc-100">
              Features
            </a>
            <a href="#languages" className="text-sm text-zinc-400 transition hover:text-zinc-100">
              Languages
            </a>
            <a href="#pricing" className="text-sm text-zinc-400 transition hover:text-zinc-100">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-700"
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      {/* ---- HERO ---- */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-violet-600/15 blur-[120px]" />
          <div className="absolute right-0 top-1/3 h-[400px] w-[400px] rounded-full bg-purple-600/10 blur-[100px]" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-700/50 to-transparent" />
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-24 sm:px-6 sm:pb-32 sm:pt-32 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-1.5 text-sm text-violet-300">
              <Zap className="h-3.5 w-3.5" />
              Now supporting 11 languages
            </div>

            <h1 className="mb-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Voice Cloning for{" "}
              <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Every Language
              </span>
            </h1>

            <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-zinc-400 sm:text-xl">
              Professional voice cloning and voice design in French, Italian, Spanish, and 8 more
              languages. Starting at half the price of alternatives.
            </p>

            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-violet-600 px-8 text-base font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 hover:shadow-violet-600/40"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard/playground"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-8 text-base font-semibold text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Music className="h-4 w-4" />
                Try Playground
              </Link>
            </div>

            {/* Trust line */}
            <div className="mt-12 flex items-center justify-center gap-6 text-sm text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" /> No credit card required
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block" />
              <span className="hidden items-center gap-1.5 sm:flex">
                <Check className="h-3.5 w-3.5" /> 5,000 free credits
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block" />
              <span className="hidden items-center gap-1.5 sm:flex">
                <Globe className="h-3.5 w-3.5" /> 11 languages
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- FEATURES ---- */}
      <section id="features" className="relative border-t border-zinc-800/50 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need for{" "}
              <span className="text-violet-400">voice AI</span>
            </h2>
            <p className="text-lg text-zinc-400">
              From cloning real voices to designing new ones, NicheVoice gives you the tools to
              create professional audio in minutes.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description, gradient }) => (
              <div
                key={title}
                className="group relative rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                <div
                  className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} shadow-lg`}
                >
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="mb-3 text-xl font-semibold">{title}</h3>
                <p className="leading-relaxed text-zinc-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- LANGUAGES ---- */}
      <section id="languages" className="relative border-t border-zinc-800/50 py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/4 top-1/2 h-[300px] w-[300px] -translate-y-1/2 rounded-full bg-purple-600/5 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="text-violet-400">11 Languages</span>, One Platform
            </h2>
            <p className="text-lg text-zinc-400">
              Generate natural-sounding speech in any of our supported languages. More languages
              added regularly.
            </p>
          </div>

          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <div
                key={lang.code}
                className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 px-5 py-4 transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                <span className="text-2xl" role="img" aria-label={lang.name}>
                  {FLAG_EMOJI[lang.flag] || lang.flag}
                </span>
                <div>
                  <div className="text-sm font-medium">{lang.name}</div>
                  <div className="text-xs text-zinc-500">{lang.native}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- PRICING PREVIEW ---- */}
      <section id="pricing" className="relative border-t border-zinc-800/50 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Simple,{" "}
              <span className="text-violet-400">transparent pricing</span>
            </h2>
            <p className="text-lg text-zinc-400">
              Start free. Scale as you grow. No hidden fees.
            </p>
          </div>

          <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map(([key, plan]) => {
              const isPopular = key === "creator";
              return (
                <div
                  key={key}
                  className={`relative flex flex-col rounded-2xl border p-6 transition ${
                    isPopular
                      ? "border-violet-500/50 bg-violet-500/5 shadow-lg shadow-violet-500/10"
                      : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-semibold text-white">
                      Popular
                    </div>
                  )}
                  <h3 className="mb-1 text-lg font-semibold">{plan.name}</h3>
                  <div className="mb-4">
                    <span className="text-3xl font-bold">
                      {plan.price === 0 ? "Free" : `$${plan.price}`}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-sm text-zinc-500">/month</span>
                    )}
                  </div>
                  <p className="mb-4 text-sm text-zinc-400">
                    {(plan.credits / 1000).toFixed(0)}k credits/month
                  </p>
                  <ul className="mb-6 flex-1 space-y-2 text-sm text-zinc-400">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-violet-400" />
                      Text-to-Speech
                    </li>
                    {plan.cloning && (
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-violet-400" />
                        Voice Cloning
                      </li>
                    )}
                    {plan.api && (
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-violet-400" />
                        API Access
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 text-sm font-medium text-violet-400 transition hover:text-violet-300"
            >
              View full pricing details
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---- FOOTER ---- */}
      <footer className="border-t border-zinc-800/50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-2 text-lg font-bold">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
                <Mic2 className="h-4 w-4 text-white" />
              </div>
              <span className="text-violet-400">NicheVoice</span>
            </div>

            <nav className="flex items-center gap-6 text-sm text-zinc-500">
              <Link href="/pricing" className="transition hover:text-zinc-300">
                Pricing
              </Link>
              <Link href="/login" className="transition hover:text-zinc-300">
                Sign in
              </Link>
              <Link href="/register" className="transition hover:text-zinc-300">
                Register
              </Link>
            </nav>

            <p className="text-sm text-zinc-600">
              &copy; {new Date().getFullYear()} NicheVoice. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
