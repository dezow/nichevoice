"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "./api";

interface User {
  id: string;
  email: string;
  name: string;
  language: string;
  email_verified: boolean;
}

interface AuthState {
  user: User | null;
  plan: string;
  credits: number;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [plan, setPlan] = useState("free");
  const [credits, setCredits] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setPlan(data.plan);
      setCredits(data.credits);
    } catch {
      setUser(null);
      api.setToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (api.getToken()) fetchMe();
    else setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.login(email, password);
    api.setToken(data.access_token);
    localStorage.setItem("nv_refresh", data.refresh_token);
    await fetchMe();
  };

  const register = async (email: string, password: string, name: string) => {
    const data = await api.register(email, password, name);
    api.setToken(data.access_token);
    localStorage.setItem("nv_refresh", data.refresh_token);
    await fetchMe();
  };

  const logout = () => {
    api.setToken(null);
    localStorage.removeItem("nv_refresh");
    setUser(null);
    setPlan("free");
    setCredits(0);
  };

  return (
    <AuthContext.Provider value={{ user, plan, credits, loading, login, register, logout, refresh: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
