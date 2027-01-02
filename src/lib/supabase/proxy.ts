import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";

const PUBLIC_PATHS = new Set(["/", "/login", "/admin/login"]);

function isProtectedPath(pathname: string): boolean {
  if (pathname === "/admin/login") return false;
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/portal") ||
    pathname.startsWith("/change-password")
  );
}

/** Refresh Supabase auth session and enforce role/status/password-change route protection. */
export async function updateSessionAndGuard(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
    getPublicEnv();

  const supabase = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  const pathname = request.nextUrl.pathname;

  // Skip heavy auth/profile DB roundtrips on background router prefetches
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetch) {
    return supabaseResponse;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (isProtectedPath(pathname)) {
      const loginPath = pathname.startsWith("/admin") ? "/admin/login" : "/login";
      const loginUrl = new URL(loginPath, request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  // Fetch profile for active/role/must_change_password checks
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active, must_change_password")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    const disabledUrl = new URL("/login", request.url);
    disabledUrl.searchParams.set("error", "account_disabled");
    return NextResponse.redirect(disabledUrl);
  }

  // Force password change on first login before accessing any portal/admin route
  if (profile.must_change_password && pathname !== "/change-password") {
    return NextResponse.redirect(new URL("/change-password", request.url));
  }

  if (!profile.must_change_password && pathname === "/change-password") {
    const home = profile.role === "admin" ? "/admin" : "/portal";
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Redirect logged-in users away from /login or /admin/login
  if (PUBLIC_PATHS.has(pathname) && (pathname === "/login" || pathname === "/admin/login")) {
    const home = profile.role === "admin" ? "/admin" : "/portal";
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Role isolation: admin -> /admin only; client -> /portal only
  if (pathname.startsWith("/admin") && profile.role !== "admin") {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  if (pathname.startsWith("/portal") && profile.role !== "client") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return supabaseResponse;
}
