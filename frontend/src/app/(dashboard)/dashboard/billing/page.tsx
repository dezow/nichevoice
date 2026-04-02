"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CreditCard,
  Coins,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Loader2,
  Crown,
  AlertTriangle,
  Package,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { cn, formatCredits } from "@/lib/utils";
import { PLANS, CREDIT_PACKS } from "@/lib/constants";

interface Subscription {
  plan: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
}

interface CreditTransaction {
  id: string;
  type: string;
  description: string;
  amount: number;
  created_at: string;
}

interface CreditsResponse {
  balance: number;
  transactions: CreditTransaction[];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function BillingPage() {
  const { credits, plan, refresh } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [loadingPack, setLoadingPack] = useState<string | null>(null);

  const currentPlan = PLANS[plan as keyof typeof PLANS] || PLANS.free;
  const creditPercent = currentPlan.credits > 0 ? Math.min(100, (credits / currentPlan.credits) * 100) : 0;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [subData, credData] = await Promise.all([
        api.getSubscription().catch(() => null),
        api.getCredits().catch(() => ({ balance: 0, transactions: [] })),
      ]);
      setSubscription(subData);
      setTransactions((credData as CreditsResponse).transactions || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleCancel() {
    if (!confirm("Are you sure you want to cancel your subscription? You will keep your current credits until the end of the billing period.")) return;
    setCancelLoading(true);
    try {
      await api.cancelSubscription();
      await fetchData();
      await refresh();
    } catch {
      // silent
    } finally {
      setCancelLoading(false);
    }
  }

  async function handleBuyPack(packId: string) {
    setLoadingPack(packId);
    try {
      const data = await api.checkout({ credit_pack: packId });
      if (data.url) window.location.href = data.url;
    } catch {
      // silent
    } finally {
      setLoadingPack(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <CreditCard className="h-6 w-6 text-violet-400" />
          <h1 className="text-2xl font-bold">Billing</h1>
        </div>
        <p className="text-sm text-zinc-500">
          Manage your credits, subscription, and purchases.
        </p>
      </div>

      {/* Top cards: Credit Balance + Current Plan */}
      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        {/* Credit Balance */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-zinc-400">
            <Coins className="h-4 w-4 text-violet-400" />
            Credit Balance
          </div>
          <div className="mb-4 flex items-baseline gap-2">
            <span className="text-5xl font-bold text-violet-400">
              {formatCredits(credits)}
            </span>
            <span className="text-sm text-zinc-500">
              / {formatCredits(currentPlan.credits)} monthly
            </span>
          </div>
          {/* Visual meter */}
          <div className="mb-2 h-3 overflow-hidden rounded-full bg-zinc-800">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                creditPercent > 50
                  ? "bg-violet-500"
                  : creditPercent > 20
                    ? "bg-yellow-500"
                    : "bg-red-500"
              )}
              style={{ width: `${creditPercent}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500">
            {creditPercent.toFixed(0)}% of monthly allowance remaining
          </p>
        </div>

        {/* Current Plan */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-zinc-400">
            <Crown className="h-4 w-4 text-violet-400" />
            Current Plan
          </div>
          <div className="mb-2 flex items-center gap-3">
            <h3 className="text-3xl font-bold capitalize">{plan}</h3>
            {subscription?.status === "active" && (
              <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                Active
              </span>
            )}
            {subscription?.status === "canceled" && (
              <span className="rounded-full border border-yellow-500/20 bg-yellow-500/10 px-2.5 py-0.5 text-xs font-medium text-yellow-400">
                Canceling
              </span>
            )}
          </div>

          {subscription && (
            <div className="mb-4 flex items-center gap-4 text-sm text-zinc-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(subscription.current_period_start)} -{" "}
                {formatDate(subscription.current_period_end)}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Link href="/pricing">
              <Button variant="secondary" size="sm">
                <ArrowUpRight className="h-4 w-4" />
                {plan === "free" ? "Upgrade Plan" : "Change Plan"}
              </Button>
            </Link>
            {plan !== "free" && subscription?.status === "active" && (
              <Button
                variant="ghost"
                size="sm"
                disabled={cancelLoading}
                onClick={handleCancel}
              >
                {cancelLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                Cancel Subscription
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Buy Credits */}
      <div className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-violet-400" />
          <h2 className="text-lg font-semibold">Buy Credits</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREDIT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="flex flex-col items-center rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-center transition hover:border-zinc-700"
            >
              <Coins className="mb-2 h-7 w-7 text-violet-400" />
              <div className="mb-0.5 text-xl font-bold">
                {formatCredits(pack.credits)}
              </div>
              <div className="mb-0.5 text-xs text-zinc-500">credits</div>
              <div className="mb-4 text-lg font-semibold text-violet-400">
                ${pack.price}
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={loadingPack === pack.id}
                onClick={() => handleBuyPack(pack.id)}
              >
                {loadingPack === pack.id ? "Redirecting..." : "Buy"}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction History */}
      <div>
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-violet-400" />
          <h2 className="text-lg font-semibold">Transaction History</h2>
        </div>

        {transactions.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 py-12 text-center">
            <CreditCard className="mx-auto mb-3 h-10 w-10 text-zinc-700" />
            <p className="text-sm text-zinc-500">No transactions yet.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-800">
            {/* Header */}
            <div className="hidden border-b border-zinc-800 bg-zinc-900/80 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 md:grid md:grid-cols-[140px_100px_1fr_100px]">
              <div>Date</div>
              <div>Type</div>
              <div>Description</div>
              <div className="text-right">Amount</div>
            </div>

            {/* Rows */}
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="border-b border-zinc-800 px-4 py-3 last:border-b-0 md:grid md:grid-cols-[140px_100px_1fr_100px] md:items-center"
              >
                <div className="mb-1 text-sm text-zinc-400 md:mb-0">
                  {formatDate(tx.created_at)}
                </div>
                <div className="mb-1 text-sm capitalize text-zinc-500 md:mb-0">
                  {tx.type}
                </div>
                <div className="mb-1 text-sm text-zinc-300 md:mb-0">
                  {tx.description}
                </div>
                <div
                  className={cn(
                    "text-sm font-semibold md:text-right",
                    tx.amount > 0 ? "text-emerald-400" : "text-red-400"
                  )}
                >
                  <span className="inline-flex items-center gap-1">
                    {tx.amount > 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {tx.amount > 0 ? "+" : ""}
                    {formatCredits(Math.abs(tx.amount))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
