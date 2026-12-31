import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  profile: ProfileRow;
}

/**
 * Return the authenticated user and profile, or null if not signed in.
 * Memoized per request with React cache() so Layout + Page share one lookup.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<ProfileRow>();

  if (!profile) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    profile,
  };
});

/**
 * Require an active, authenticated user.
 * Redirects to /login if unauthenticated/disabled, or /change-password if required.
 */
export async function requireAuth(options?: {
  allowPasswordChangePending?: boolean;
}): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }

  if (!ctx.profile.is_active) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    redirect("/login?error=account_disabled");
  }

  if (
    ctx.profile.must_change_password &&
    !options?.allowPasswordChangePending
  ) {
    redirect("/change-password");
  }

  return ctx;
}

/** Require a specific role (`admin` or `client`), redirecting mismatches to their own area. */
export async function requireRole(role: UserRole): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (ctx.profile.role !== role) {
    redirect(ctx.profile.role === "admin" ? "/admin" : "/portal");
  }
  return ctx;
}
