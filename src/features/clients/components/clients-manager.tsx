"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  createClientAction,
  createClientResetLinkAction,
  resetClientPasswordAction,
  toggleClientActiveAction,
} from "@/features/clients/actions";
import type { PaginatedClients } from "@/features/clients/queries";
import type { ContributorRow, PackageRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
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
import { Modal } from "@/components/ui/modal";

function generateTempPassword(length = 14): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function ClientsManager({
  initialData,
  initialSearch,
  packages = [],
  accounts = [],
}: {
  initialData: PaginatedClients;
  initialSearch: string;
  packages?: PackageRow[];
  accounts?: ContributorRow[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showCreate, setShowCreate] = React.useState(false);
  const [selectedPackageId, setSelectedPackageId] = React.useState(
    packages[0]?.id ?? ""
  );
  const [tempPassword, setTempPassword] = React.useState("");
  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [revealedIds, setRevealedIds] = React.useState<Record<string, boolean>>(
    {}
  );
  const [lastCreatedCreds, setLastCreatedCreds] = React.useState<{
    email: string;
    password: string;
  } | null>(null);
  const [actionMessage, setActionMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [resetTarget, setResetTarget] = React.useState<{
    id: string;
    name: string;
  } | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = React.useState("");
  const [resetLinkModal, setResetLinkModal] = React.useState<{
    name: string;
    url: string;
  } | null>(null);
  const [copiedResetLink, setCopiedResetLink] = React.useState(false);

  const [createState, createFormAction, isCreating] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createClientAction>> | null,
      formData: FormData
    ) => {
      const res = await createClientAction(prev, formData);
      if (res.ok) {
        setLastCreatedCreds({
          email: res.data.email,
          password: res.data.temporaryPassword,
        });
        setActionMessage({
          type: "success",
          text: `Client created (${res.data.email}). Copy their credentials below.`,
        });
        setShowCreate(false);
        setTempPassword("");
      }
      return res;
    },
    null
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchInput.trim()) {
      params.set("q", searchInput.trim());
    } else {
      params.delete("q");
    }
    params.set("page", "1");
    router.push(`/admin/clients?${params.toString()}`);
  };

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    router.push(`/admin/clients?${params.toString()}`);
  };

  const handleToggleActive = async (clientId: string, nextActive: boolean) => {
    setBusyId(clientId);
    setActionMessage(null);
    const res = await toggleClientActiveAction({
      clientId,
      isActive: nextActive,
    });
    setBusyId(null);
    if (!res.ok) {
      setActionMessage({ type: "error", text: res.error.message });
      return;
    }
    setActionMessage({
      type: "success",
      text: nextActive ? "Client account enabled." : "Client account disabled.",
    });
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusyId(resetTarget.id);
    setActionMessage(null);
    const res = await resetClientPasswordAction({
      clientId: resetTarget.id,
      temporaryPassword: resetPasswordValue,
    });
    setBusyId(null);
    if (!res.ok) {
      setActionMessage({ type: "error", text: res.error.message });
      return;
    }
    setActionMessage({
      type: "success",
      text: `Temporary password updated for ${resetTarget.name}.`,
    });
    setResetTarget(null);
    setResetPasswordValue("");
  };

  const totalPages = Math.max(
    1,
    Math.ceil(initialData.total / initialData.pageSize)
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted">
            Provision client logins with temporary passwords and manage access.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setShowCreate((prev) => !prev);
            if (!tempPassword) setTempPassword(generateTempPassword());
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showCreate ? "Close form" : "New client"}
        </Button>
      </div>

      {actionMessage ? (
        <div
          role={actionMessage.type === "error" ? "alert" : "status"}
          className={
            actionMessage.type === "error"
              ? "rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
              : "rounded-[var(--radius)] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          }
        >
          {actionMessage.text}
        </div>
      ) : null}

      {lastCreatedCreds ? (
        <Card className="border-success/40 bg-success/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 text-sm">
            <div>
              <p className="font-semibold text-foreground">
                Client Login Credentials
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Email: <code className="text-foreground">{lastCreatedCreds.email}</code>{" "}
                · Password:{" "}
                <code className="text-foreground">{lastCreatedCreds.password}</code>
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(
                    `Email: ${lastCreatedCreds.email}\nPassword: ${lastCreatedCreds.password}`
                  );
                  setCopiedId("banner");
                  setTimeout(() => setCopiedId(null), 2000);
                }}
              >
                {copiedId === "banner" ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedId === "banner" ? "Copied" : "Copy login"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setLastCreatedCreds(null)}
              >
                Dismiss
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Add Client & Project"
        description="Create the client login, pick a plan, and assign Reddit accounts in one step."
        maxWidthClass="max-w-2xl"
      >
            <form
              action={createFormAction}
              className="grid gap-4 sm:grid-cols-2"
              noValidate
            >
              {createState && !createState.ok ? (
                <div
                  role="alert"
                  className="sm:col-span-2 rounded-[var(--radius)] border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
                >
                  {createState.error.message}
                </div>
              ) : null}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-name">Client name *</Label>
                <Input
                  id="client-name"
                  name="name"
                  required
                  placeholder="Acme SaaS"
                />
                {createState &&
                !createState.ok &&
                createState.error.fieldErrors?.name?.[0] ? (
                  <p className="text-xs text-danger">
                    {createState.error.fieldErrors.name[0]}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-email">Email *</Label>
                <Input
                  id="client-email"
                  name="email"
                  type="email"
                  required
                  placeholder="founder@acme.com"
                />
                {createState &&
                !createState.ok &&
                createState.error.fieldErrors?.email?.[0] ? (
                  <p className="text-xs text-danger">
                    {createState.error.fieldErrors.email[0]}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-plan">Plan (optional)</Label>
                <select
                  id="client-plan"
                  name="packageId"
                  value={selectedPackageId}
                  onChange={(e) => setSelectedPackageId(e.target.value)}
                  className="h-10 rounded-[var(--radius)] border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="">Custom quotas (no plan)</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.post_quota} posts · {p.comment_quota}{" "}
                      comments)
                    </option>
                  ))}
                </select>
              </div>

              {selectedPackageId === "" ? (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="client-custom-posts">Custom posts</Label>
                    <Input
                      id="client-custom-posts"
                      name="customPosts"
                      type="number"
                      min={0}
                      defaultValue={0}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="client-custom-comments">
                      Custom comments
                    </Label>
                    <Input
                      id="client-custom-comments"
                      name="customComments"
                      type="number"
                      min={0}
                      defaultValue={0}
                    />
                  </div>
                </>
              ) : null}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-brand">
                  Project name (optional, defaults to client name)
                </Label>
                <Input
                  id="client-brand"
                  name="brandName"
                  placeholder="Acme Launch"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="client-temp-password">
                  Temporary password *
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="client-temp-password"
                    name="temporaryPassword"
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="At least 8 characters"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTempPassword(generateTempPassword())}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Generate
                  </Button>
                </div>
              </div>

              {accounts.length > 0 ? (
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <Label>Assign Reddit accounts to project (optional)</Label>
                  <div className="flex flex-wrap gap-2">
                    {accounts.map((acc) => (
                      <label
                        key={acc.id}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary"
                      >
                        <input
                          type="checkbox"
                          name="contributorIds"
                          value={acc.id}
                          className="h-3.5 w-3.5"
                        />
                        <span className="font-mono">{acc.reddit_username}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create client & project"}
                </Button>
              </div>
            </form>
      </Modal>

      <Modal
        open={Boolean(resetLinkModal)}
        onClose={() => setResetLinkModal(null)}
        title={`One-Time Reset Link: ${resetLinkModal?.name ?? ""}`}
        description="Send this link to the user on Telegram. It expires automatically after 24 hours or immediately after they change their password."
      >
        {resetLinkModal ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border bg-background p-3 font-mono text-xs break-all text-foreground">
              {resetLinkModal.url}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetLinkModal(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(resetLinkModal.url);
                  setCopiedResetLink(true);
                }}
              >
                {copiedResetLink ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Copied Link
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy One-Time Link
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password: ${resetTarget?.name ?? ""}`}
        description="Set a new temporary password. The client will be prompted to change it on next login."
      >
        {resetTarget ? (
          <form
            onSubmit={handleResetPassword}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reset-temp-password">
                New temporary password
              </Label>
              <div className="flex gap-2">
                <Input
                  id="reset-temp-password"
                  value={resetPasswordValue}
                  onChange={(e) => setResetPasswordValue(e.target.value)}
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setResetPasswordValue(generateTempPassword())
                  }
                >
                  Generate
                </Button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busyId === resetTarget.id}>
                Save password
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Client Directory</CardTitle>
            <CardDescription>
              {initialData.total} client account
              {initialData.total === 1 ? "" : "s"}
            </CardDescription>
          </div>
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, company, Telegram..."
              aria-label="Search clients"
              className="w-60"
            />
            <Button type="submit" variant="outline">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
          </form>
        </CardHeader>
        <CardContent>
          {initialData.error ? (
            <div
              role="alert"
              className="rounded-[var(--radius)] border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
            >
              {initialData.error}
            </div>
          ) : initialData.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <Users className="h-8 w-8 text-muted" aria-hidden="true" />
              <p className="text-sm font-medium">No clients found</p>
              <p className="text-xs text-muted">
                Create your first client account using the &ldquo;New
                client&rdquo; button above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th className="py-3 pr-4 font-medium">Client</th>
                    <th className="py-3 pr-4 font-medium">Password</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {initialData.items.map((client) => (
                    <tr key={client.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{client.name}</div>
                        <div className="text-xs text-muted">{client.email}</div>
                      </td>
                      <td className="py-3 pr-4">
                        {client.current_password ? (
                          <div className="inline-flex items-center gap-1.5">
                            <code className="rounded bg-background px-2 py-0.5 text-xs">
                              {revealedIds[client.id]
                                ? client.current_password
                                : "••••••••••"}
                            </code>
                            <button
                              type="button"
                              aria-label="Toggle password visibility"
                              onClick={() =>
                                setRevealedIds((prev) => ({
                                  ...prev,
                                  [client.id]: !prev[client.id],
                                }))
                              }
                              className="cursor-pointer p-1 text-muted hover:text-foreground"
                            >
                              {revealedIds[client.id] ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label="Copy password"
                              onClick={() => {
                                void navigator.clipboard.writeText(
                                  client.current_password ?? ""
                                );
                                setCopiedId(client.id);
                                setTimeout(() => setCopiedId(null), 2000);
                              }}
                              className="cursor-pointer p-1 text-muted hover:text-foreground"
                            >
                              {copiedId === client.id ? (
                                <Check className="h-3.5 w-3.5 text-success" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge
                            variant={client.is_active ? "success" : "danger"}
                          >
                            {client.is_active ? "Active" : "Disabled"}
                          </Badge>
                          {client.must_change_password ? (
                            <Badge variant="warning">Temp Password</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === client.id}
                            onClick={async () => {
                              setBusyId(client.id);
                              setActionMessage(null);
                              const res = await createClientResetLinkAction(
                                client.id
                              );
                              setBusyId(null);
                              if (!res.ok) {
                                setActionMessage({
                                  type: "error",
                                  text: res.error.message,
                                });
                                return;
                              }
                              setCopiedResetLink(false);
                              setResetLinkModal({
                                name: client.name,
                                url: res.data.url,
                              });
                            }}
                          >
                            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Reset link
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === client.id}
                            onClick={() => {
                              setResetTarget({
                                id: client.id,
                                name: client.name,
                              });
                              setResetPasswordValue(generateTempPassword());
                            }}
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            Reset password
                          </Button>
                          <Button
                            size="sm"
                            variant={client.is_active ? "outline" : "primary"}
                            disabled={busyId === client.id}
                            onClick={() =>
                              handleToggleActive(client.id, !client.is_active)
                            }
                          >
                            {client.is_active ? (
                              <>
                                <ShieldBan
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Disable
                              </>
                            ) : (
                              <>
                                <ShieldCheck
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Enable
                              </>
                            )}
                          </Button>
                        </div>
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
                Page {initialData.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={initialData.page <= 1}
                  onClick={() => handlePageChange(initialData.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={initialData.page >= totalPages}
                  onClick={() => handlePageChange(initialData.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
