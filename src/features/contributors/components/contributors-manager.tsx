"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, Upload, UserCheck, Shield } from "lucide-react";
import {
  createBrandAccountAction,
  createContributorAction,
  importContributorsCsvAction,
  updateBrandAccountStatusAction,
  updateContributorStatusAction,
} from "@/features/contributors/actions";
import type { BrandAccountWithClient } from "@/features/contributors/queries";
import type {
  BrandAccountStatus,
  ContributorRow,
  ContributorStatus,
} from "@/types/database";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const contributorBadgeVariant: Record<ContributorStatus, BadgeVariant> = {
  active: "success",
  in_use: "primary",
  paused: "warning",
  suspended: "danger",
};

const brandBadgeVariant: Record<BrandAccountStatus, BadgeVariant> = {
  active: "success",
  paused: "warning",
  suspended: "danger",
};

export function ContributorsManager({
  contributors,
  brandAccounts,
  clientOptions,
  initialSearch,
  initialStatus,
}: {
  contributors: {
    items: ContributorRow[];
    total: number;
    page: number;
    pageSize: number;
    error?: string;
  };
  brandAccounts: {
    items: BrandAccountWithClient[];
    total: number;
    error?: string;
  };
  clientOptions: { id: string; name: string; company: string | null }[];
  initialSearch: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tab, setTab] = React.useState<"contributors" | "brand_accounts">(
    "contributors"
  );
  const [showAddContributor, setShowAddContributor] = React.useState(false);
  const [showCsvImport, setShowCsvImport] = React.useState(false);
  const [showAddBrand, setShowAddBrand] = React.useState(false);
  const [csvText, setCsvText] = React.useState(
    "name,contact,reddit_username,status,notes\n"
  );
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [statusFilter, setStatusFilter] = React.useState(initialStatus);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const [contribState, contribAction, isAddingContrib] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createContributorAction>> | null,
      fd: FormData
    ) => {
      const res = await createContributorAction(prev, fd);
      if (res.ok) {
        setFeedback({ type: "success", text: "Contributor added." });
        setShowAddContributor(false);
      }
      return res;
    },
    null
  );

  const [brandState, brandAction, isAddingBrand] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createBrandAccountAction>> | null,
      fd: FormData
    ) => {
      const res = await createBrandAccountAction(prev, fd);
      if (res.ok) {
        setFeedback({ type: "success", text: "Brand account added." });
        setShowAddBrand(false);
      }
      return res;
    },
    null
  );

  const applyFilter = (nextSearch: string, nextStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    else params.delete("q");
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    else params.delete("status");
    params.set("page", "1");
    router.push(`/admin/contributors?${params.toString()}`);
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await importContributorsCsvAction(csvText);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error.message });
      return;
    }
    const errNote =
      res.data.errors.length > 0
        ? ` (${res.data.errors.length} row(s) skipped due to validation errors)`
        : "";
    setFeedback({
      type: "success",
      text: `Imported ${res.data.importedCount} contributor(s)${errNote}.`,
    });
    setShowCsvImport(false);
  };

  const totalPages = Math.max(
    1,
    Math.ceil(contributors.total / contributors.pageSize)
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Accounts &amp; Brand Accounts
          </h1>
          <p className="text-sm text-muted">
            Manage real Reddit accounts (admin-only) and official client
            brand accounts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === "contributors" ? "primary" : "outline"}
            onClick={() => setTab("contributors")}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            Accounts ({contributors.total})
          </Button>
          <Button
            variant={tab === "brand_accounts" ? "primary" : "outline"}
            onClick={() => setTab("brand_accounts")}
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            Brand Accounts ({brandAccounts.total})
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              : "rounded-[var(--radius)] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {tab === "contributors" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setShowAddContributor((v) => !v);
                setShowCsvImport(false);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add account
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowCsvImport((v) => !v);
                setShowAddContributor(false);
              }}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import CSV
            </Button>
          </div>

          {showAddContributor ? (
            <Card>
              <CardHeader>
                <CardTitle>Add Account</CardTitle>
                <CardDescription>
                  Account contact details and notes are never visible to
                  clients.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  action={contribAction}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  {contribState && !contribState.ok ? (
                    <div
                      role="alert"
                      className="sm:col-span-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                    >
                      {contribState.error.message}
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contrib-name">Name *</Label>
                    <Input id="contrib-name" name="name" required />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contrib-username">Reddit username *</Label>
                    <Input
                      id="contrib-username"
                      name="redditUsername"
                      required
                      placeholder="u/example_user"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contrib-contact">Contact (Telegram/Email)</Label>
                    <Input id="contrib-contact" name="contact" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="contrib-status">Status</Label>
                    <select
                      id="contrib-status"
                      name="status"
                      defaultValue="active"
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm text-foreground"
                    >
                      <option value="active">Active</option>
                      <option value="in_use">In Use</option>
                      <option value="paused">Paused</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="contrib-notes">Notes</Label>
                    <Input
                      id="contrib-notes"
                      name="notes"
                      placeholder="Niche, karma, subreddit fit..."
                    />
                  </div>
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowAddContributor(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isAddingContrib}>
                      {isAddingContrib ? "Saving..." : "Save contributor"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {showCsvImport ? (
            <Card>
              <CardHeader>
                <CardTitle>Import Accounts via CSV</CardTitle>
                <CardDescription>
                  Required columns: <code>name</code>,{" "}
                  <code>reddit_username</code>. Optional: <code>contact</code>,{" "}
                  <code>status</code>, <code>notes</code>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCsvImport} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="csv-file">Upload CSV file</Label>
                    <Input
                      id="csv-file"
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFile}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="csv-paste">Or paste CSV rows</Label>
                    <textarea
                      id="csv-paste"
                      rows={5}
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                      className="w-full rounded-[var(--radius)] border border-border bg-surface p-3 font-mono text-xs text-foreground"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowCsvImport(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={busy}>
                      {busy ? "Importing..." : "Import CSV"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Accounts</CardTitle>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyFilter(searchInput, statusFilter);
                }}
                className="flex flex-wrap gap-2"
              >
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search name, u/handle..."
                  aria-label="Search contributors"
                  className="w-48"
                />
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    applyFilter(searchInput, e.target.value);
                  }}
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="in_use">In Use</option>
                  <option value="paused">Paused</option>
                  <option value="suspended">Suspended</option>
                </select>
                <Button type="submit" variant="outline">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Filter
                </Button>
              </form>
            </CardHeader>
            <CardContent>
              {contributors.error ? (
                <div
                  role="alert"
                  className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
                >
                  {contributors.error}
                </div>
              ) : contributors.items.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  No contributors match your filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted">
                        <th className="py-3 pr-4 font-medium">Name</th>
                        <th className="py-3 pr-4 font-medium">Reddit</th>
                        <th className="py-3 pr-4 font-medium">Contact</th>
                        <th className="py-3 pr-4 font-medium">Status</th>
                        <th className="py-3 text-right font-medium">
                          Change Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {contributors.items.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 pr-4">
                            <div className="font-medium">{c.name}</div>
                            {c.notes ? (
                              <div className="text-xs text-muted">{c.notes}</div>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs">
                            {c.reddit_username}
                          </td>
                          <td className="py-3 pr-4 text-muted">
                            {c.contact || "—"}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={contributorBadgeVariant[c.status]}>
                              {c.status.replace("_", " ")}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            <select
                              aria-label={`Status for ${c.name}`}
                              value={c.status}
                              onChange={async (e) => {
                                const res = await updateContributorStatusAction({
                                  id: c.id,
                                  status: e.target.value,
                                });
                                setFeedback(
                                  res.ok
                                    ? {
                                        type: "success",
                                        text: "Contributor status updated.",
                                      }
                                    : { type: "error", text: res.error.message }
                                );
                              }}
                              className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                            >
                              <option value="active">Active</option>
                              <option value="in_use">In Use</option>
                              <option value="paused">Paused</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {totalPages > 1 ? (
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
                  <span>
                    Page {contributors.page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={contributors.page <= 1}
                      onClick={() => {
                        const params = new URLSearchParams(
                          searchParams.toString()
                        );
                        params.set("page", String(contributors.page - 1));
                        router.push(`/admin/contributors?${params.toString()}`);
                      }}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={contributors.page >= totalPages}
                      onClick={() => {
                        const params = new URLSearchParams(
                          searchParams.toString()
                        );
                        params.set("page", String(contributors.page + 1));
                        router.push(`/admin/contributors?${params.toString()}`);
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <div>
            <Button
              variant="primary"
              onClick={() => setShowAddBrand((v) => !v)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add brand account
            </Button>
          </div>

          {showAddBrand ? (
            <Card>
              <CardHeader>
                <CardTitle>Add Client Brand Account</CardTitle>
                <CardDescription>
                  Official brand Reddit accounts owned by a client.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  action={brandAction}
                  className="grid gap-4 sm:grid-cols-3"
                >
                  {brandState && !brandState.ok ? (
                    <div
                      role="alert"
                      className="sm:col-span-3 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                    >
                      {brandState.error.message}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="brand-client">Client *</Label>
                    <select
                      id="brand-client"
                      name="clientId"
                      required
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                    >
                      <option value="">Select client...</option>
                      {clientOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.company ? ` (${c.company})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="brand-username">Reddit username *</Label>
                    <Input
                      id="brand-username"
                      name="redditUsername"
                      required
                      placeholder="u/acme_official"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="brand-status">Status</Label>
                    <select
                      id="brand-status"
                      name="status"
                      defaultValue="active"
                      className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 sm:col-span-3">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowAddBrand(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isAddingBrand}>
                      {isAddingBrand ? "Saving..." : "Save brand account"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Client Brand Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              {brandAccounts.items.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  No brand accounts registered yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted">
                        <th className="py-3 pr-4 font-medium">Reddit</th>
                        <th className="py-3 pr-4 font-medium">Client</th>
                        <th className="py-3 pr-4 font-medium">Status</th>
                        <th className="py-3 text-right font-medium">
                          Change Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {brandAccounts.items.map((ba) => (
                        <tr key={ba.id}>
                          <td className="py-3 pr-4 font-mono text-xs">
                            {ba.reddit_username}
                          </td>
                          <td className="py-3 pr-4">
                            {ba.client_name}
                            {ba.client_company ? (
                              <span className="text-xs text-muted">
                                {" "}
                                ({ba.client_company})
                              </span>
                            ) : null}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={brandBadgeVariant[ba.status]}>
                              {ba.status}
                            </Badge>
                          </td>
                          <td className="py-3 text-right">
                            <select
                              aria-label={`Status for ${ba.reddit_username}`}
                              value={ba.status}
                              onChange={async (e) => {
                                const res =
                                  await updateBrandAccountStatusAction({
                                    id: ba.id,
                                    status: e.target.value,
                                  });
                                setFeedback(
                                  res.ok
                                    ? {
                                        type: "success",
                                        text: "Brand account status updated.",
                                      }
                                    : { type: "error", text: res.error.message }
                                );
                              }}
                              className="h-8 rounded-[var(--radius)] border border-border bg-surface px-2 text-xs"
                            >
                              <option value="active">Active</option>
                              <option value="paused">Paused</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
