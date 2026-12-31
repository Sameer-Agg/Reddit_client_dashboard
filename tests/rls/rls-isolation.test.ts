import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim();
    }
  }
}

loadDotEnv();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

const hasEnv = Boolean(SUPABASE_URL && ANON_KEY && SERVICE_KEY);

describe.skipIf(!hasEnv)("RLS cross-client & admin-only isolation", () => {
  let adminClient: SupabaseClient;
  let clientAClient: SupabaseClient;
  let clientBClient: SupabaseClient;

  let clientAId = "";
  let clientBId = "";
  let pkgId = "";
  let orderAId = "";
  let orderBId = "";
  let projectAId = "";
  let projectBId = "";
  let noteBId = "";
  let ready = false;

  beforeAll(async () => {
    adminClient = createClient(SUPABASE_URL!, SERVICE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify migrations are applied before creating test fixtures
    const { error: probeError } = await adminClient
      .from("profiles")
      .select("id")
      .limit(1);

    if (probeError) {
      console.warn(
        "Skipping live RLS test: migrations not yet applied to Supabase:",
        probeError.message
      );
      return;
    }

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const emailA = `rls-a-${suffix}@example.com`;
    const emailB = `rls-b-${suffix}@example.com`;
    const password = "RlsTestPassword123!";

    const userA = await adminClient.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    const userB = await adminClient.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });

    if (!userA.data.user || !userB.data.user) {
      throw new Error("Failed to create test users for RLS suite");
    }

    clientAId = userA.data.user.id;
    clientBId = userB.data.user.id;

    await adminClient.from("profiles").insert([
      {
        id: clientAId,
        name: "Client A",
        role: "client",
        is_active: true,
        must_change_password: false,
      },
      {
        id: clientBId,
        name: "Client B",
        role: "client",
        is_active: true,
        must_change_password: false,
      },
    ]);

    const pkgRes = await adminClient
      .from("packages")
      .insert({
        name: `RLS-Pkg-${suffix}`,
        post_quota: 2,
        comment_quota: 5,
        price_cents: 10000,
        is_active: true,
      })
      .select("id")
      .single();
    pkgId = pkgRes.data!.id;

    const ordersRes = await adminClient
      .from("orders")
      .insert([
        {
          client_id: clientAId,
          package_id: pkgId,
          package_name: `RLS-Pkg-${suffix}`,
          post_quota: 2,
          comment_quota: 5,
          source: "telegram",
          payment_status: "paid",
        },
        {
          client_id: clientBId,
          package_id: pkgId,
          package_name: `RLS-Pkg-${suffix}`,
          post_quota: 2,
          comment_quota: 5,
          source: "bhw",
          payment_status: "paid",
        },
      ])
      .select("id, client_id");

    orderAId = ordersRes.data!.find((o) => o.client_id === clientAId)!.id;
    orderBId = ordersRes.data!.find((o) => o.client_id === clientBId)!.id;

    const projRes = await adminClient
      .from("projects")
      .insert([
        {
          client_id: clientAId,
          order_id: orderAId,
          brand_name: "Brand A",
          status: "active",
        },
        {
          client_id: clientBId,
          order_id: orderBId,
          brand_name: "Brand B",
          status: "active",
        },
      ])
      .select("id, client_id");

    projectAId = projRes.data!.find((p) => p.client_id === clientAId)!.id;
    projectBId = projRes.data!.find((p) => p.client_id === clientBId)!.id;

    const noteRes = await adminClient
      .from("internal_notes")
      .insert({
        project_id: projectBId,
        author_id: clientBId,
        body: "Secret agency note",
      })
      .select("id")
      .single();
    noteBId = noteRes.data!.id;

    clientAClient = createClient(SUPABASE_URL!, ANON_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await clientAClient.auth.signInWithPassword({ email: emailA, password });

    clientBClient = createClient(SUPABASE_URL!, ANON_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await clientBClient.auth.signInWithPassword({ email: emailB, password });

    ready = true;
  });

  afterAll(async () => {
    if (!adminClient) return;
    if (noteBId) await adminClient.from("internal_notes").delete().eq("id", noteBId);
    if (projectAId || projectBId) {
      await adminClient
        .from("projects")
        .delete()
        .in("id", [projectAId, projectBId].filter(Boolean));
    }
    if (orderAId || orderBId) {
      await adminClient
        .from("orders")
        .delete()
        .in("id", [orderAId, orderBId].filter(Boolean));
    }
    if (pkgId) await adminClient.from("packages").delete().eq("id", pkgId);
    if (clientAId) await adminClient.auth.admin.deleteUser(clientAId);
    if (clientBId) await adminClient.auth.admin.deleteUser(clientBId);
  });

  it("allows Client A to read own project but blocks reading Client B's project", async () => {
    if (!ready) return;
    const own = await clientAClient
      .from("projects")
      .select("id, brand_name")
      .eq("id", projectAId);
    expect(own.data?.length).toBe(1);

    const cross = await clientAClient
      .from("projects")
      .select("id, brand_name")
      .eq("id", projectBId);
    expect(cross.data).toEqual([]);
  });

  it("blocks clients from reading contributors, assignments, internal_notes, or audit_logs", async () => {
    if (!ready) return;
    const [contrib, assign, notes, audits] = await Promise.all([
      clientAClient.from("contributors").select("*"),
      clientAClient.from("assignments").select("*"),
      clientAClient.from("internal_notes").select("*"),
      clientAClient.from("audit_logs").select("*"),
    ]);

    expect(contrib.data).toEqual([]);
    expect(assign.data).toEqual([]);
    expect(notes.data).toEqual([]);
    expect(audits.data).toEqual([]);
  });

  it("blocks a client from escalating their own profile role to admin", async () => {
    if (!ready) return;
    const { error } = await clientBClient
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", clientBId);
    expect(error).not.toBeNull();
  });
});
