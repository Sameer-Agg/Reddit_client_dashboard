import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("static security review", () => {
  const srcFiles = walkFiles(path.resolve(process.cwd(), "src"));

  it("never imports server-only admin client or service role key in client components", () => {
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      const isClient =
        content.startsWith('"use client"') || content.startsWith("'use client'");
      if (!isClient) continue;

      expect(content).not.toContain("@/lib/supabase/admin");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(content).not.toContain("SUPABASE_SECRET_KEY");
    }
  });

  it("ensures every feature Server Action file enforces auth/role checks", () => {
    const actionFiles = srcFiles.filter((f) => f.endsWith("actions.ts"));
    expect(actionFiles.length).toBeGreaterThan(0);

    for (const file of actionFiles) {
      if (file.includes(`${path.sep}auth${path.sep}`)) continue; // login/logout are public entrypoints
      const content = fs.readFileSync(file, "utf8");
      if (file.includes(`${path.sep}store${path.sep}`)) {
        // Storefront has a rate-limited public order action + admin-guarded status update
        expect(content.includes("checkRateLimit(")).toBe(true);
        expect(content.includes("requireRole(")).toBe(true);
        continue;
      }
      const hasGuard =
        content.includes("requireRole(") || content.includes("requireAuth(");
      expect(hasGuard).toBe(true);
    }
  });
});
