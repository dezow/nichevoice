import { Mic2 } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-2 text-2xl font-bold text-zinc-100"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <Mic2 className="h-5 w-5 text-white" />
          </div>
          NicheVoice
        </Link>

        {/* Card */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-8 shadow-xl">
          {children}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500">
          &copy; {new Date().getFullYear()} NicheVoice. All rights reserved.
        </p>
      </div>
    </div>
  );
}
