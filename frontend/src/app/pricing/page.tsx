"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  X,
  Mic2,
  Zap,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Coins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { formatCredits } from "@/lib/utils";
import { PLANS, CREDIT_PACKS } from "@/lib/constants";

const PLAN_FEATURES: Record<
  string,
  { highlights: string[]; limits: string[] }
> = {
  free: {
    highlights: [
      "Text-to-Speech generation",
      "Voice Design (9 base speakers)",
      "Audio Playground (unlimited)",
      "Community support",
    ],
    limits: [
      "No voice cloning",
      "No API access",
      "Standard queue priority",
    ],
  },
  starter: {
    highlights: [
      "Everything in Free",
      "Voice Cloning (up to 3 voices)",
      "Higher quality output",
      "Email support",
    ],
    limits: ["No API access", "Standard queue priority"],
  },
  creator: {
    highlights: [
      "Everything in Starter",
      "Voice Cloning (up to 10 voices)",
      "Priority queue",
      "Priority email support",
    ],
    limits: ["No API access"],
  },
  pro: {
    highlights: [
      "Everything in Creator",
      "Unlimited voice cloning",
      "Full REST API access",
      "Highest queue priority",
      "Dedicated support",
    ],
    limits: [],
  },
};

const FAQ = [
  {
    q: "What are credits and how are they used?",
    a: "Credits are our billing unit. Each character of generated speech costs roughly 1 credit. Credits refresh monthly with your subscription, and unused credits do not roll over. You can also purchase credit packs for one-time top-ups.",
  },
  {
    q: "Can I change plans at any time?",
    a: "Yes. You can upgrade or downgrade at any time. When upgrading, you receive the new credit allowance immediately. Downgrades take effect at the next billing cycle.",
  },
  {
    q: "What audio formats are supported?",
    a: "Generated audio is delivered as WAV files. The Audio Playground lets you convert to MP3, FLAC, OGG, and other formats, and apply effects like reverb, EQ, and normalization.",
  },
  {
    q: "Is the Audio Playground really free?",
    a: "Yes, completely. The Playground runs audio processing tools (trim, convert, effects) that don't require GPU inference. No account or credits needed.",
  },
  {
    q: "How does voice cloning work?",
    a: "Upload a short audio sample (10-30 seconds recommended) of the target voice. Our model extracts voice characteristics and can then generate new speech in that voice across all 11 supported languages.",
  },
];

export default function PricingPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [loadingPack, setLoadingPack] = useState<string | null>(null);

  const plans = Object.entries(PLANS) as [
    string,
    (typeof PLANS)[keyof typeof PLANS],
  ][];

  async function handleSubscribe(planKey: string) {
    if (!user) {
      router.push("/register");
      return;
    }
    if (planKey === "free") {
      router.push("/dashboard/tts");
      return;
    }
    setLoadingPlan(planKey);
    try {
      const data = await api.checkout({ plan: planKey });
      if (data.url) window.location.href = data.url;
    } catch {
      // handle error silently
    } finally {
      setLoadingPlan(null);
    }
  }

  async function handleBuyPack(packId: string) {
    if (!user) {
      router.push("/register");
      return;
    }
    setLoadingPack(packId);
    try {
      const data = await api.checkout({ credit_pack: packId });
      if (data.url) window.location.href = data.url;
    } catch {
      // handle error silently
    } finally {
      setLoadingPack(null);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold tracking-wide"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600">
              <Mic2 className="h-4 w-4 text-white" />
            </div>
            <span className="text-violet-400">NicheVoice</span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <Link
              href="/#features"
              className="text-sm text-zinc-400 transition hover:text-zinc-100"
            >
              Features
            </Link>
            <Link
              href="/#languages"
              className="text-sm text-zinc-400 transition hover:text-zinc-100"
            >
              Languages
            </Link>
            <span className="text-sm font-medium text-violet-400">Pricing</span>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard/tts"
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-700"
              >
                Dashboard
              </Link>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pb-8 pt-20 sm:pt-28">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-violet-600/10 blur-[120px]" />
        </div>
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Choose your{" "}
            <span className="bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">
              plan
            </span>
          </h1>
          <p className="text-lg text-zinc-400">
            Start free and upgrade when you need more. All plans include full
            Text-to-Speech, Voice Design, and the Audio Playground.
          </p>
        </div>
      </section>

      {/* Plan cards */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map(([key, plan]) => {
            const features = PLAN_FEATURES[key];
            const isPopular = key === "creator";
            return (
              <div
                key={key}
                className={`relative flex flex-col rounded-2xl border p-6 ${
                  isPopular
                    ? "border-violet-500/50 bg-violet-500/5 shadow-xl shadow-violet-500/10"
                    : "border-zinc-800 bg-zinc-900/50"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-semibold text-white">
                    Most Popular
                  </div>
                )}
                <h3 className="mb-1 text-lg font-semibold">{plan.name}</h3>
                <div className="mb-1">
                  <span className="text-4xl font-bold">
                    {plan.price === 0 ? "Free" : `$${plan.price}`}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-sm text-zinc-500">/month</span>
                  )}
                </div>
                <p className="mb-6 text-sm text-zinc-500">
                  {formatCredits(plan.credits)} credits/month
                </p>

                {/* Included */}
                <ul className="mb-4 flex-1 space-y-2.5">
                  {features.highlights.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-zinc-300"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                      {f}
                    </li>
                  ))}
                  {features.limits.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-zinc-500"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Button
                  variant={isPopular ? "primary" : "secondary"}
                  className="w-full"
                  disabled={loadingPlan === key}
                  onClick={() => handleSubscribe(key)}
                >
                  {loadingPlan === key
                    ? "Redirecting..."
                    : key === "free"
                      ? "Get Started"
                      : "Subscribe"}
                  {loadingPlan !== key && (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Credit Packs */}
        <div className="mt-24">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight">
              Need more credits?
            </h2>
            <p className="text-lg text-zinc-400">
              Top up anytime with a one-time credit pack. No subscription
              changes needed.
            </p>
          </div>

          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CREDIT_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="flex flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 text-center transition hover:border-zinc-700"
              >
                <Coins className="mb-3 h-8 w-8 text-violet-400" />
                <div className="mb-1 text-2xl font-bold">
                  {formatCredits(pack.credits)}
                </div>
                <div className="mb-1 text-sm text-zinc-500">credits</div>
                <div className="mb-5 text-lg font-semibold text-violet-400">
                  ${pack.price}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  disabled={loadingPack === pack.id}
                  onClick={() => handleBuyPack(pack.id)}
                >
                  {loadingPack === pack.id ? "Redirecting..." : "Buy Pack"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="mx-auto mt-24 max-w-3xl">
          <h2 className="mb-10 text-center text-3xl font-bold tracking-tight">
            Frequently asked questions
          </h2>

          <div className="space-y-3">
            {FAQ.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-200 transition hover:text-zinc-100"
                  >
                    {item.q}
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-zinc-800 px-6 py-4 text-sm leading-relaxed text-zinc-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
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
              <Link href="/" className="transition hover:text-zinc-300">
                Home
              </Link>
              <Link href="/login" className="transition hover:text-zinc-300">
                Sign in
              </Link>
              <Link
                href="/register"
                className="transition hover:text-zinc-300"
              >
                Register
              </Link>
            </nav>
            <p className="text-sm text-zinc-600">
              &copy; {new Date().getFullYear()} NicheVoice. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
