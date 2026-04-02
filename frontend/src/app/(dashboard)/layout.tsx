"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { formatCredits } from "@/lib/utils";
import {
  Mic,
  Wand2,
  Music,
  History,
  CreditCard,
  Settings,
  LogOut,
  Headphones,
  LayoutDashboard,
  Coins,
} from "lucide-react";
import { useEffect } from "react";

const NAV_ITEMS = [
  { href: "/dashboard/playground", label: "Playground", icon: Music },
  { href: "/dashboard/tts", label: "Text-to-Speech", icon: Headphones },
  { href: "/dashboard/clone", label: "Voice Cloning", icon: Mic },
  { href: "/dashboard/design", label: "Voice Design", icon: Wand2 },
  { href: "/dashboard/voices", label: "My Voices", icon: LayoutDashboard },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, credits, plan, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [loading, user, router]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen bg-zinc-950">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  if (!user) return null;

  return (
    <div className="flex h-screen bg-zinc-950">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-zinc-800 flex flex-col">
        <div className="p-5 border-b border-zinc-800">
          <Link
            href="/"
            className="text-xl font-bold text-violet-400 tracking-wide"
          >
            NicheVoice
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  active
                    ? "bg-violet-600/20 text-violet-300"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-zinc-800">
          <div className="flex items-center gap-2 mb-3">
            <Coins size={16} className="text-violet-400" />
            <span className="text-sm text-zinc-400">Credits</span>
            <span className="ml-auto text-sm font-semibold text-violet-300">
              {formatCredits(credits)}
            </span>
          </div>
          <div className="text-xs text-zinc-500 mb-3">
            Plan:{" "}
            <span className="text-zinc-300 capitalize">{plan}</span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-red-400 transition-colors w-full"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      {/* Main */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
