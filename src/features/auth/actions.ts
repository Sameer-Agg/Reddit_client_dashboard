"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { err, ok, type ActionResult } from "@/lib/errors";
import {
  changePasswordSchema,
  loginSchema,
  resetWithCurrentPasswordSchema,
} from "@/features/auth/schemas";
import { hashResetToken, isResetTokenValid } from "@/features/auth/reset-tokens";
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
  const identifier = parsed.data.email.trim().toLowerCase();
  const rate = await checkRateLimit(
    `login:${ip}:${identifier}`,
    LOGIN_RATE_LIMIT,
    LOGIN_WINDOW_MS
  );

  if (!rate.allowed) {
    return err(
      "RATE_LIMITED",
      "Too many login attempts. Please wait a few minutes and try again."
    );
  }

  const admin = createSupabaseAdminClient();
  let emailLower = identifier;
  if (!identifier.includes("@")) {
    let userIdMatch: string | null = null;
    const { data: byUsername, error: userErr } = await admin
      .from("profiles")
      .select("id")
      .ilike("username", identifier)
      .maybeSingle<{ id: string }>();

    if (!userErr && byUsername) {
      userIdMatch = byUsername.id;
    } else {
      const { data: byName } = await admin
        .from("profiles")
        .select("id")
        .ilike("name", identifier)
        .maybeSingle<{ id: string }>();
      if (byName) userIdMatch = byName.id;
    }

    if (userIdMatch) {
      const { data: authUser } = await admin.auth.admin.getUserById(userIdMatch);
      if (authUser.user?.email) {
        emailLower = authUser.user.email.toLowerCase();
      }
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: emailLower,
    password: parsed.data.password,
  });

  if (signInError || !data.user) {
    return err("UNAUTHORIZED", "Invalid username/email or password.");
  }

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

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Sign in to the dedicated /admin/login portal using .env ADMIN_* credentials. */
export async function adminLoginAction(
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
      "Please enter your admin username/email and password.",
      parsed.error.flatten().fieldErrors
    );
  }

  const envEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const envUser = (process.env.ADMIN_USERNAME || "").trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD || "";

  if (!envEmail || !envPassword) {
    return err(
      "INTERNAL_ERROR",
      "Admin credentials are not configured in .env (ADMIN_EMAIL / ADMIN_PASSWORD)."
    );
  }

  const ip = await getClientIp();
  const identifier = parsed.data.email.trim().toLowerCase();
  const rate = await checkRateLimit(
    `admin-login:${ip}:${identifier}`,
    LOGIN_RATE_LIMIT,
    LOGIN_WINDOW_MS
  );
  if (!rate.allowed) {
    return err(
      "RATE_LIMITED",
      "Too many login attempts. Please wait a few minutes and try again."
    );
  }

  const idMatches =
    safeEqualText(identifier, envEmail) ||
    (envUser.length > 0 && safeEqualText(identifier, envUser));
  const passMatches = safeEqualText(parsed.data.password, envPassword);

  if (!idMatches || !passMatches) {
    return err("UNAUTHORIZED", "Invalid admin credentials.");
  }

  const admin = createSupabaseAdminClient();
  const supabase = await createSupabaseServerClient();

  let { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: envEmail,
    password: envPassword,
  });

  if (signInError || !data.user) {
    // Sync Supabase Auth admin user with .env ADMIN_EMAIL / ADMIN_PASSWORD
    const { data: listData } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const existingAdmin = listData?.users?.find(
      (u) => u.email?.toLowerCase() === envEmail
    );

    if (existingAdmin) {
      await admin.auth.admin.updateUserById(existingAdmin.id, {
        password: envPassword,
      });
      await admin.from("profiles").upsert(
        {
          id: existingAdmin.id,
          name: process.env.ADMIN_USERNAME || "Agency Admin",
          username: process.env.ADMIN_USERNAME || "admin",
          role: "admin",
          is_active: true,
          must_change_password: false,
        },
        { onConflict: "id" }
      );
    } else {
      const { data: created } = await admin.auth.admin.createUser({
        email: envEmail,
        password: envPassword,
        email_confirm: true,
        user_metadata: { name: "Agency Admin", role: "admin" },
      });
      if (created.user) {
        await admin.from("profiles").upsert(
          {
            id: created.user.id,
            name: process.env.ADMIN_USERNAME || "Agency Admin",
            username: process.env.ADMIN_USERNAME || "admin",
            role: "admin",
            is_active: true,
            must_change_password: false,
          },
          { onConflict: "id" }
        );
      }
    }

    const retry = await supabase.auth.signInWithPassword({
      email: envEmail,
      password: envPassword,
    });
    data = retry.data;
    signInError = retry.error;
  }

  if (signInError || !data.user) {
    return err("UNAUTHORIZED", "Could not establish admin session.");
  }

  redirect("/admin");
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

  if (profile.role === "client") {
    await admin.from("client_credentials").upsert({
      client_id: user.id,
      password_plain: parsed.data.password,
    });
  }

  redirect(profile.role === "admin" ? "/admin" : "/portal");
}

/** Sign out and return to /login. */
export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Allow an already signed-in user to reset/update their password after verifying their current password. */
export async function updateMyPasswordAction(
  _prevState: ActionResult<{ updated: true }> | null,
  formData: FormData
): Promise<ActionResult<{ updated: true }>> {
  const parsed = resetWithCurrentPasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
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

  if (!user || !user.email) {
    return err("UNAUTHORIZED", "Your session expired. Please sign in again.");
  }

  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });

  if (verifyErr) {
    return err("VALIDATION_ERROR", "Current password is incorrect.", {
      currentPassword: ["Current password is incorrect"],
    });
  }

  const { error: updateAuthError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateAuthError) {
    return err("VALIDATION_ERROR", updateAuthError.message);
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", user.id)
    .select("role")
    .maybeSingle<{ role: "admin" | "client" }>();

  if (profile?.role === "client") {
    await admin.from("client_credentials").upsert({
      client_id: user.id,
      password_plain: parsed.data.password,
    });
  }

  return ok({ updated: true });
}

/** Consume a one-time password reset token link, update the user's password, and expire the token immediately. */
export async function consumePasswordResetLinkAction(
  _prevState: ActionResult<{ updated: true }> | null,
  formData: FormData
): Promise<ActionResult<{ updated: true }>> {
  const token = String(formData.get("token") ?? "").trim();
  const parsed = changePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!token) {
    return err("VALIDATION_ERROR", "Missing reset token.");
  }

  if (!parsed.success) {
    return err(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please check the password fields.",
      parsed.error.flatten().fieldErrors
    );
  }

  const admin = createSupabaseAdminClient();
  const tokenHash = hashResetToken(token);

  const { data: row } = await admin
    .from("password_reset_tokens")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", tokenHash)
    .maybeSingle<{
      id: string;
      user_id: string;
      expires_at: string;
      used_at: string | null;
    }>();

  if (!isResetTokenValid(row)) {
    return err(
      "UNAUTHORIZED",
      "This password reset link is invalid, expired, or has already been used."
    );
  }

  const nowIso = new Date().toISOString();

  // Atomically mark used first so concurrent submissions cannot reuse the token
  const { data: claimed, error: claimErr } = await admin
    .from("password_reset_tokens")
    .update({ used_at: nowIso })
    .eq("id", row!.id)
    .is("used_at", null)
    .select("id")
    .maybeSingle();

  if (claimErr || !claimed) {
    return err(
      "UNAUTHORIZED",
      "This password reset link has already been used."
    );
  }

  const { error: authError } = await admin.auth.admin.updateUserById(
    row!.user_id,
    { password: parsed.data.password }
  );

  if (authError) {
    return err("INTERNAL_ERROR", authError.message);
  }

  await admin
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", row!.user_id);

  await admin.from("client_credentials").upsert({
    client_id: row!.user_id,
    password_plain: parsed.data.password,
  });

  return ok({ updated: true });
}
