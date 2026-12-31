"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { err, type ActionResult } from "@/lib/errors";
import { changePasswordSchema, loginSchema } from "@/features/auth/schemas";
import type { ProfileRow } from "@/types/database";

const LOGIN_RATE_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip") || "unknown";
}

/** Sign in with email and password (no public sign-up). */
export async function loginAction(
  _prevState: ActionResult<{ redirectTo: string }> | null,
  formData: FormData
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      "Please check your email and password.",
      parsed.error.flatten().fieldErrors
    );
  }

  const ip = await getClientIp();
  const emailLower = parsed.data.email.toLowerCase();
  const rate = await checkRateLimit(
    `login:${ip}:${emailLower}`,
    LOGIN_RATE_LIMIT,
    LOGIN_WINDOW_MS
  );

  if (!rate.allowed) {
    return err(
      "RATE_LIMITED",
      "Too many login attempts. Please wait a few minutes and try again."
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: emailLower,
    password: parsed.data.password,
  });

  if (signInError || !data.user) {
    return err("UNAUTHORIZED", "Invalid email or password.");
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single<ProfileRow>();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return err(
      "FORBIDDEN",
      "Your account is disabled. Please contact the agency administrator."
    );
  }

  if (profile.must_change_password) {
    redirect("/change-password");
  }

  redirect(profile.role === "admin" ? "/admin" : "/portal");
}

/** Update the authenticated user's password and clear must_change_password. */
export async function changePasswordAction(
  _prevState: ActionResult<{ updated: true }> | null,
  formData: FormData
): Promise<ActionResult<{ updated: true }>> {
  const parsed = changePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return err("UNAUTHORIZED", "Your session expired. Please sign in again.");
  }

  const { error: updateAuthError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateAuthError) {
    return err("VALIDATION_ERROR", updateAuthError.message);
  }

  const admin = createSupabaseAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", user.id)
    .select("role")
    .single<{ role: "admin" | "client" }>();

  if (profileError || !profile) {
    return err("INTERNAL_ERROR", "Password updated, but profile update failed.");
  }

  redirect(profile.role === "admin" ? "/admin" : "/portal");
}

/** Sign out and return to /login. */
export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
