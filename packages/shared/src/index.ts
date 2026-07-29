import { z } from "zod";

export const roleHierarchy = [
  "SUPER_ADMIN",
  "TENANT_ADMIN",
  "LAB_MANAGER",
  "PATHOLOGIST",
  "TECHNICIAN",
  "PHLEBOTOMIST",
  "RECEPTIONIST",
  "VIEWER"
] as const;

export const userRoleSchema = z.enum(roleHierarchy);
export type UserRole = z.infer<typeof userRoleSchema>;

export const userStatusSchema = z.enum(["ACTIVE", "INACTIVE", "LOCKED"]);
export type UserStatus = z.infer<typeof userStatusSchema>;

export const tenantStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);
export type TenantStatus = z.infer<typeof tenantStatusSchema>;

export const sessionStatusSchema = z.enum(["ACTIVE", "REVOKED", "EXPIRED"]);
export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export const loginSchema = z.object({
  tenantCode: z.string().trim().min(2).max(16),
  email: z.string().trim().email(),
  password: z.string().min(8)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32)
});

export const logoutSchema = refreshSchema;

export const accessTokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  tenantId: z.string().uuid(),
  role: userRoleSchema,
  email: z.string().email()
});

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>;

export function canAccessRole(currentRole: UserRole, requiredRole: UserRole) {
  return roleHierarchy.indexOf(currentRole) <= roleHierarchy.indexOf(requiredRole);
}

export function getRoleColor(role: UserRole) {
  const colors: Record<UserRole, string> = {
    SUPER_ADMIN: "bg-rose-100 text-rose-700",
    TENANT_ADMIN: "bg-violet-100 text-violet-700",
    LAB_MANAGER: "bg-sky-100 text-sky-700",
    PATHOLOGIST: "bg-indigo-100 text-indigo-700",
    TECHNICIAN: "bg-emerald-100 text-emerald-700",
    PHLEBOTOMIST: "bg-amber-100 text-amber-700",
    RECEPTIONIST: "bg-cyan-100 text-cyan-700",
    VIEWER: "bg-slate-100 text-slate-700"
  };

  return colors[role];
}
