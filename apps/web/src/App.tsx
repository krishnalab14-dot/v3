import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { loginSchema, userRoleSchema } from "@lims/shared";
import {
  LimsButton,
  LimsCard,
  LimsInput,
  LimsLoadingState,
  LimsPageHeader,
  LimsStatusPill
} from "@lims/ui";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { z } from "zod";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const ACCESS_TOKEN_KEY = "lims.accessToken";
const REFRESH_TOKEN_KEY = "lims.refreshToken";

type LoginFormState = z.infer<typeof loginSchema>;

function readStoredToken(key: string) {
  return window.localStorage.getItem(key) ?? "";
}

function writeStoredTokens(accessToken: string, refreshToken: string) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

function clearStoredTokens() {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function apiFetch<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message ?? "Request failed");
  }

  if (response.status === 204) {
    return null as T;
  }

  return (await response.json()) as T;
}

function LoginScreen({
  onAuthenticated
}: {
  onAuthenticated: (tokens: { accessToken: string; refreshToken: string }) => void;
}) {
  const navigate = useNavigate();
  const [values, setValues] = useState<LoginFormState>({
    tenantCode: "DEMO",
    email: "admin@demo.local",
    password: "ChangeMe123!"
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof LoginFormState, string>>>({});

  const loginMutation = useMutation({
    mutationFn: async (payload: LoginFormState) =>
      apiFetch<{
        accessToken: string;
        refreshToken: string;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload)
      }),
    onSuccess: (data) => {
      onAuthenticated(data);
      navigate("/dashboard");
    }
  });

  function updateValue<K extends keyof LoginFormState>(key: K, value: LoginFormState[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        tenantCode: flattened.tenantCode?.[0],
        email: flattened.email?.[0],
        password: flattened.password?.[0]
      });
      return;
    }

    setFieldErrors({});
    await loginMutation.mutateAsync(parsed.data);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-10">
      <div className="grid w-full gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <LimsCard className="bg-slate-950 text-white">
          <LimsPageHeader
            title="Multi-tenant LIMS foundation"
            subtitle="Production-ready scaffold for auth, tenant isolation, and the first shared UI kit."
          />
          <div className="mt-8 grid gap-4 text-sm text-slate-300 md:grid-cols-2">
            <div className="rounded-2xl bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Security</p>
              <p className="mt-2 text-base text-white">JWT access tokens, rotating refresh sessions, bcrypt passwords.</p>
            </div>
            <div className="rounded-2xl bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Platform</p>
              <p className="mt-2 text-base text-white">React + Vite, Fastify API, Drizzle ORM, PostgreSQL-ready schema.</p>
            </div>
          </div>
        </LimsCard>

        <LimsCard>
          <LimsPageHeader
            title="Sign in"
            subtitle="Use the seeded credentials to verify the foundation milestone end to end."
          />
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <LimsInput
              label="Tenant code"
              value={values.tenantCode}
              onChange={(event) => updateValue("tenantCode", event.target.value.toUpperCase())}
              error={fieldErrors.tenantCode}
              autoComplete="organization"
            />
            <LimsInput
              label="Email"
              type="email"
              value={values.email}
              onChange={(event) => updateValue("email", event.target.value)}
              error={fieldErrors.email}
              autoComplete="email"
            />
            <LimsInput
              label="Password"
              type="password"
              value={values.password}
              onChange={(event) => updateValue("password", event.target.value)}
              error={fieldErrors.password}
              autoComplete="current-password"
            />
            {loginMutation.isError ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {(loginMutation.error as Error).message}
              </p>
            ) : null}
            <LimsButton className="w-full" disabled={loginMutation.isPending} type="submit">
              {loginMutation.isPending ? "Signing in..." : "Sign in"}
            </LimsButton>
          </form>
        </LimsCard>
      </div>
    </div>
  );
}

function DashboardScreen({
  accessToken,
  onLogout
}: {
  accessToken: string;
  onLogout: () => Promise<void>;
}) {
  const meQuery = useQuery({
    queryKey: ["me", accessToken],
    queryFn: () =>
      apiFetch<{
        user: {
          name: string;
          email: string;
          role: string;
          tenantId: string;
        };
        tenant?: {
          id: string;
          code: string;
          name: string;
          status: string;
        };
      }>("/me", {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
  });

  const role = useMemo(() => {
    const parsed = userRoleSchema.safeParse(meQuery.data?.user.role);
    return parsed.success ? parsed.data : null;
  }, [meQuery.data?.user.role]);

  if (meQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <LimsLoadingState label="Loading your tenant context..." />
      </div>
    );
  }

  if (meQuery.isError || !meQuery.data) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <LimsCard>
          <p className="text-sm text-rose-700">
            {(meQuery.error as Error | undefined)?.message ?? "Unable to load your tenant context."}
          </p>
        </LimsCard>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      <LimsCard>
        <LimsPageHeader
          title="Foundation complete"
          subtitle="The first milestone proves the app, auth flow, tenant context, and shared UI base."
          actions={
            <LimsButton type="button" variant="ghost" onClick={() => void onLogout()}>
              Sign out
            </LimsButton>
          }
        />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">User</p>
            <p className="mt-2 text-lg font-semibold text-slate-950">{meQuery.data.user.name}</p>
            <p className="text-sm text-slate-600">{meQuery.data.user.email}</p>
            <div className="mt-3">
              <LimsStatusPill tone="success">{role ?? meQuery.data.user.role}</LimsStatusPill>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Tenant</p>
            <p className="mt-2 text-lg font-semibold text-slate-950">{meQuery.data.tenant?.name}</p>
            <p className="text-sm text-slate-600">{meQuery.data.tenant?.code}</p>
            <div className="mt-3">
              <LimsStatusPill>{meQuery.data.tenant?.status ?? "UNKNOWN"}</LimsStatusPill>
            </div>
          </div>
        </div>
      </LimsCard>
    </div>
  );
}

export default function App() {
  const [accessToken, setAccessToken] = useState(() => readStoredToken(ACCESS_TOKEN_KEY));
  const [refreshToken, setRefreshToken] = useState(() => readStoredToken(REFRESH_TOKEN_KEY));

  async function handleLogout() {
    if (refreshToken) {
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken })
      }).catch(() => null);
    }

    clearStoredTokens();
    setAccessToken("");
    setRefreshToken("");
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          accessToken ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginScreen
              onAuthenticated={(tokens) => {
                writeStoredTokens(tokens.accessToken, tokens.refreshToken);
                setAccessToken(tokens.accessToken);
                setRefreshToken(tokens.refreshToken);
              }}
            />
          )
        }
      />
      <Route
        path="/dashboard"
        element={
          accessToken ? (
            <DashboardScreen accessToken={accessToken} onLogout={handleLogout} />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
    </Routes>
  );
}
