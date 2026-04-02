const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) localStorage.setItem("nv_token", token);
    else localStorage.removeItem("nv_token");
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("nv_token");
    }
    return this.token;
  }

  private async fetch(path: string, options: RequestInit = {}): Promise<any> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    };
    const token = this.getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
    // Don't set Content-Type for FormData
    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "API error");
    }
    if (res.status === 204) return null;
    return res.json();
  }

  // Auth
  register(email: string, password: string, name: string) {
    return this.fetch("/api/auth/register", { method: "POST", body: JSON.stringify({ email, password, name }) });
  }
  login(email: string, password: string) {
    return this.fetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  }
  refreshToken(refresh_token: string) {
    return this.fetch("/api/auth/refresh", { method: "POST", body: JSON.stringify({ refresh_token }) });
  }
  getMe() {
    return this.fetch("/api/auth/me");
  }

  // Voices
  getVoices() {
    return this.fetch("/api/voices/");
  }
  getPresets() {
    return this.fetch("/api/voices/presets");
  }
  createClonedVoice(formData: FormData) {
    return this.fetch("/api/voices/clone", { method: "POST", body: formData });
  }
  createDesignedVoice(data: { name: string; speaker: string; instruct: string; language: string }) {
    return this.fetch("/api/voices/design", { method: "POST", body: JSON.stringify(data) });
  }
  deleteVoice(voiceId: string) {
    return this.fetch(`/api/voices/${voiceId}`, { method: "DELETE" });
  }

  // Generation
  generate(data: { voice_id: string; text: string; language: string; temperature?: number }) {
    return this.fetch("/api/generate/", { method: "POST", body: JSON.stringify(data) });
  }
  getJob(jobId: string) {
    return this.fetch(`/api/generate/${jobId}`);
  }
  getJobs(page: number = 1) {
    return this.fetch(`/api/generate/?page=${page}`);
  }
  getJobAudioUrl(jobId: string) {
    return `${API_BASE}/api/generate/${jobId}/audio`;
  }

  // Audio Playground (no auth needed)
  uploadAudio(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    return this.fetch("/api/audio/upload", { method: "POST", body: fd });
  }
  trimAudio(data: { file_id: string; src_ext: string; start: number; end: number; out_format?: string }) {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => fd.append(k, String(v)));
    return this.fetch("/api/audio/trim", { method: "POST", body: fd });
  }
  convertAudio(data: { file_id: string; src_ext: string; out_format: string; bitrate?: string; gain_db?: number }) {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => fd.append(k, String(v)));
    return this.fetch("/api/audio/convert", { method: "POST", body: fd });
  }
  applyEffects(data: { file_id: string; src_ext: string; reverb?: boolean; eq_bass_db?: number; eq_mid_db?: number; eq_treble_db?: number; normalize?: boolean }) {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => fd.append(k, String(v)));
    return this.fetch("/api/audio/effects", { method: "POST", body: fd });
  }
  getAudioDownloadUrl(fileId: string) {
    return `${API_BASE}/api/audio/download/${fileId}`;
  }
  getAudioPreviewUrl(fileId: string) {
    return `${API_BASE}/api/audio/preview/${fileId}`;
  }

  // Billing
  checkout(data: { plan?: string; credit_pack?: string }) {
    return this.fetch("/api/billing/checkout", { method: "POST", body: JSON.stringify(data) });
  }
  getSubscription() {
    return this.fetch("/api/billing/subscription");
  }
  cancelSubscription() {
    return this.fetch("/api/billing/cancel", { method: "POST" });
  }
  getCredits() {
    return this.fetch("/api/billing/credits");
  }

  // Settings
  updateProfile(data: { name?: string; language?: string }) {
    return this.fetch("/api/auth/me", { method: "PATCH", body: JSON.stringify(data) });
  }
  getApiKeys() {
    return this.fetch("/api/auth/api-keys");
  }
  createApiKey() {
    return this.fetch("/api/auth/api-keys", { method: "POST" });
  }
  deleteApiKey(keyId: string) {
    return this.fetch(`/api/auth/api-keys/${keyId}`, { method: "DELETE" });
  }
}

export const api = new ApiClient();
