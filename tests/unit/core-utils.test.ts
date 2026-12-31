import { describe, expect, it } from "vitest";
import { err, ok } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { getPublicEnv } from "@/lib/env";

describe("core utilities", () => {
  it("merges tailwind classes cleanly with cn()", () => {
    expect(cn("px-2 py-2", "px-4")).toBe("py-2 px-4");
  });

  it("returns consistent ok/err ActionResult shapes", () => {
    const success = ok({ id: "123" });
    expect(success).toEqual({ ok: true, data: { id: "123" } });

    const failure = err("QUOTA_EXCEEDED", "Order post quota reached");
    expect(failure).toEqual({
      ok: false,
      error: {
        code: "QUOTA_EXCEEDED",
        message: "Order post quota reached",
      },
    });
  });

  it("validates public env variables with Zod", () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-test-key";

    const parsed = getPublicEnv();
    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-test-key");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  });
});
