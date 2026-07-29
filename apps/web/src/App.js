import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { loginSchema, userRoleSchema } from "@lims/shared";
import { LimsButton, LimsCard, LimsInput, LimsLoadingState, LimsPageHeader, LimsStatusPill } from "@lims/ui";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const ACCESS_TOKEN_KEY = "lims.accessToken";
const REFRESH_TOKEN_KEY = "lims.refreshToken";
function readStoredToken(key) {
    return window.localStorage.getItem(key) ?? "";
}
function writeStoredTokens(accessToken, refreshToken) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}
function clearStoredTokens() {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}
async function apiFetch(path, init) {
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
        return null;
    }
    return (await response.json());
}
function LoginScreen({ onAuthenticated }) {
    const navigate = useNavigate();
    const [values, setValues] = useState({
        tenantCode: "DEMO",
        email: "admin@demo.local",
        password: "ChangeMe123!"
    });
    const [fieldErrors, setFieldErrors] = useState({});
    const loginMutation = useMutation({
        mutationFn: async (payload) => apiFetch("/auth/login", {
            method: "POST",
            body: JSON.stringify(payload)
        }),
        onSuccess: (data) => {
            onAuthenticated(data);
            navigate("/dashboard");
        }
    });
    function updateValue(key, value) {
        setValues((current) => ({ ...current, [key]: value }));
    }
    async function handleSubmit(event) {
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
    return (_jsx("div", { className: "mx-auto flex min-h-screen max-w-6xl items-center px-6 py-10", children: _jsxs("div", { className: "grid w-full gap-6 lg:grid-cols-[1.2fr_0.8fr]", children: [_jsxs(LimsCard, { className: "bg-slate-950 text-white", children: [_jsx(LimsPageHeader, { title: "Multi-tenant LIMS foundation", subtitle: "Production-ready scaffold for auth, tenant isolation, and the first shared UI kit." }), _jsxs("div", { className: "mt-8 grid gap-4 text-sm text-slate-300 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl bg-white/5 p-4", children: [_jsx("p", { className: "text-xs uppercase tracking-[0.2em] text-slate-400", children: "Security" }), _jsx("p", { className: "mt-2 text-base text-white", children: "JWT access tokens, rotating refresh sessions, bcrypt passwords." })] }), _jsxs("div", { className: "rounded-2xl bg-white/5 p-4", children: [_jsx("p", { className: "text-xs uppercase tracking-[0.2em] text-slate-400", children: "Platform" }), _jsx("p", { className: "mt-2 text-base text-white", children: "React + Vite, Fastify API, Drizzle ORM, PostgreSQL-ready schema." })] })] })] }), _jsxs(LimsCard, { children: [_jsx(LimsPageHeader, { title: "Sign in", subtitle: "Use the seeded credentials to verify the foundation milestone end to end." }), _jsxs("form", { className: "mt-6 space-y-4", onSubmit: handleSubmit, children: [_jsx(LimsInput, { label: "Tenant code", value: values.tenantCode, onChange: (event) => updateValue("tenantCode", event.target.value.toUpperCase()), error: fieldErrors.tenantCode, autoComplete: "organization" }), _jsx(LimsInput, { label: "Email", type: "email", value: values.email, onChange: (event) => updateValue("email", event.target.value), error: fieldErrors.email, autoComplete: "email" }), _jsx(LimsInput, { label: "Password", type: "password", value: values.password, onChange: (event) => updateValue("password", event.target.value), error: fieldErrors.password, autoComplete: "current-password" }), loginMutation.isError ? (_jsx("p", { className: "rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700", children: loginMutation.error.message })) : null, _jsx(LimsButton, { className: "w-full", disabled: loginMutation.isPending, type: "submit", children: loginMutation.isPending ? "Signing in..." : "Sign in" })] })] })] }) }));
}
function DashboardScreen({ accessToken, onLogout }) {
    const meQuery = useQuery({
        queryKey: ["me", accessToken],
        queryFn: () => apiFetch("/me", {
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
        return (_jsx("div", { className: "mx-auto max-w-5xl px-6 py-10", children: _jsx(LimsLoadingState, { label: "Loading your tenant context..." }) }));
    }
    if (meQuery.isError || !meQuery.data) {
        return (_jsx("div", { className: "mx-auto max-w-5xl px-6 py-10", children: _jsx(LimsCard, { children: _jsx("p", { className: "text-sm text-rose-700", children: meQuery.error?.message ?? "Unable to load your tenant context." }) }) }));
    }
    return (_jsx("div", { className: "mx-auto min-h-screen max-w-5xl px-6 py-10", children: _jsxs(LimsCard, { children: [_jsx(LimsPageHeader, { title: "Foundation complete", subtitle: "The first milestone proves the app, auth flow, tenant context, and shared UI base.", actions: _jsx(LimsButton, { type: "button", variant: "ghost", onClick: () => void onLogout(), children: "Sign out" }) }), _jsxs("div", { className: "mt-6 grid gap-4 md:grid-cols-2", children: [_jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-4", children: [_jsx("p", { className: "text-xs uppercase tracking-[0.2em] text-slate-500", children: "User" }), _jsx("p", { className: "mt-2 text-lg font-semibold text-slate-950", children: meQuery.data.user.name }), _jsx("p", { className: "text-sm text-slate-600", children: meQuery.data.user.email }), _jsx("div", { className: "mt-3", children: _jsx(LimsStatusPill, { tone: "success", children: role ?? meQuery.data.user.role }) })] }), _jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-4", children: [_jsx("p", { className: "text-xs uppercase tracking-[0.2em] text-slate-500", children: "Tenant" }), _jsx("p", { className: "mt-2 text-lg font-semibold text-slate-950", children: meQuery.data.tenant?.name }), _jsx("p", { className: "text-sm text-slate-600", children: meQuery.data.tenant?.code }), _jsx("div", { className: "mt-3", children: _jsx(LimsStatusPill, { children: meQuery.data.tenant?.status ?? "UNKNOWN" }) })] })] })] }) }));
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
    return (_jsxs(Routes, { children: [_jsx(Route, { path: "/", element: accessToken ? (_jsx(Navigate, { to: "/dashboard", replace: true })) : (_jsx(LoginScreen, { onAuthenticated: (tokens) => {
                        writeStoredTokens(tokens.accessToken, tokens.refreshToken);
                        setAccessToken(tokens.accessToken);
                        setRefreshToken(tokens.refreshToken);
                    } })) }), _jsx(Route, { path: "/dashboard", element: accessToken ? (_jsx(DashboardScreen, { accessToken: accessToken, onLogout: handleLogout })) : (_jsx(Navigate, { to: "/", replace: true })) })] }));
}
