"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Settings,
  User,
  Globe,
  Key,
  Plus,
  Trash2,
  Copy,
  Check,
  Loader2,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";

interface ApiKey {
  id: string;
  prefix: string;
  created_at: string;
}

export default function SettingsPage() {
  const { user, plan, refresh } = useAuth();

  // Profile state
  const [name, setName] = useState(user?.name || "");
  const [language, setLanguage] = useState(user?.language || "fr");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState("");

  // API keys state (pro only)
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [keysLoading, setKeysLoading] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [creatingKey, setCreatingKey] = useState(false);
  const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync profile state when user changes
  useEffect(() => {
    if (user) {
      setName(user.name);
      setLanguage(user.language);
    }
  }, [user]);

  // Load API keys for pro users
  useEffect(() => {
    if (plan === "pro") {
      loadApiKeys();
    }
  }, [plan]);

  async function loadApiKeys() {
    setKeysLoading(true);
    try {
      const data = await api.getApiKeys();
      setApiKeys(data.keys || []);
    } catch {
      setApiKeys([]);
    } finally {
      setKeysLoading(false);
    }
  }

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setProfileError("");
    setSaved(false);
    try {
      await api.updateProfile({ name, language });
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setProfileError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateKey() {
    setCreatingKey(true);
    setNewKey(null);
    try {
      const data = await api.createApiKey();
      setNewKey(data.key);
      await loadApiKeys();
    } catch {
      // silent
    } finally {
      setCreatingKey(false);
    }
  }

  async function handleDeleteKey(keyId: string) {
    if (!confirm("Delete this API key? This action cannot be undone.")) return;
    setDeletingKeyId(keyId);
    try {
      await api.deleteApiKey(keyId);
      await loadApiKeys();
      if (newKey) setNewKey(null);
    } catch {
      // silent
    } finally {
      setDeletingKeyId(null);
    }
  }

  function handleCopyKey() {
    if (newKey) {
      navigator.clipboard.writeText(newKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <Settings className="h-6 w-6 text-violet-400" />
          <h1 className="text-2xl font-bold">Settings</h1>
        </div>
        <p className="text-sm text-zinc-500">
          Manage your profile and account settings.
        </p>
      </div>

      <div className="max-w-2xl space-y-8">
        {/* ---- Profile Section ---- */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-6 flex items-center gap-2">
            <User className="h-5 w-5 text-violet-400" />
            <h2 className="text-lg font-semibold">Profile</h2>
          </div>

          {profileError && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {profileError}
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-5">
            {/* Name */}
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Display Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                placeholder="Your name"
              />
            </div>

            {/* Email (read-only) */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={user?.email || ""}
                readOnly
                className="h-10 w-full cursor-not-allowed rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 text-sm text-zinc-500 outline-none"
              />
              <p className="mt-1 text-xs text-zinc-600">
                Email cannot be changed.
              </p>
            </div>

            {/* Language */}
            <div>
              <label
                htmlFor="language"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-zinc-300"
              >
                <Globe className="h-3.5 w-3.5 text-zinc-500" />
                Preferred Language
              </label>
              <select
                id="language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-100 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} ({lang.native})
                  </option>
                ))}
              </select>
            </div>

            {/* Save */}
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : saved ? (
                  <Check className="h-4 w-4" />
                ) : null}
                {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
              </Button>
            </div>
          </form>
        </section>

        {/* ---- API Keys Section (Pro only) ---- */}
        {plan === "pro" && (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="h-5 w-5 text-violet-400" />
                <h2 className="text-lg font-semibold">API Keys</h2>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCreateKey}
                disabled={creatingKey}
              >
                {creatingKey ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {creatingKey ? "Creating..." : "New Key"}
              </Button>
            </div>

            {/* New key alert */}
            {newKey && (
              <div className="mb-5 rounded-lg border border-violet-500/30 bg-violet-500/10 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-300">
                  <Shield className="h-4 w-4" />
                  New API Key Created
                </div>
                <p className="mb-3 text-xs text-zinc-400">
                  Copy this key now. You will not be able to see it again.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-200 break-all">
                    {newKey}
                  </code>
                  <Button variant="secondary" size="icon" onClick={handleCopyKey}>
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Key list */}
            {keysLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-zinc-500" />
              </div>
            ) : apiKeys.length === 0 ? (
              <div className="rounded-lg border border-zinc-800 py-8 text-center">
                <Key className="mx-auto mb-3 h-8 w-8 text-zinc-700" />
                <p className="text-sm text-zinc-500">
                  No API keys yet. Create one to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {apiKeys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3"
                  >
                    <div>
                      <code className="text-sm font-mono text-zinc-300">
                        {key.prefix}...
                      </code>
                      <p className="mt-0.5 text-xs text-zinc-600">
                        Created{" "}
                        {new Date(key.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={deletingKeyId === key.id}
                      onClick={() => handleDeleteKey(key.id)}
                    >
                      {deletingKeyId === key.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-zinc-500 hover:text-red-400" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Show upgrade prompt if not pro */}
        {plan !== "pro" && (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <div className="mb-2 flex items-center gap-2">
              <Key className="h-5 w-5 text-zinc-600" />
              <h2 className="text-lg font-semibold text-zinc-500">API Keys</h2>
            </div>
            <p className="mb-4 text-sm text-zinc-500">
              API access is available on the Pro plan. Upgrade to generate speech
              programmatically via our REST API.
            </p>
            <Link href="/pricing">
              <Button variant="secondary" size="sm">
                View Plans
              </Button>
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
