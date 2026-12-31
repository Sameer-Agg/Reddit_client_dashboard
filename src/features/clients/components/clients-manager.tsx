"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  createClientAction,
  resetClientPasswordAction,
  toggleClientActiveAction,
} from "@/features/clients/actions";
import type { PaginatedClients } from "@/features/clients/queries";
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
}: {
  initialData: PaginatedClients;
  initialSearch: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [showCreate, setShowCreate] = React.useState(false);
  const [tempPassword, setTempPassword] = React.useState("");
  const [searchInput, setSearchInput] = React.useState(initialSearch);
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

  const [createState, createFormAction, isCreating] = React.useActionState(
    async (
      prev: Awaited<ReturnType<typeof createClientAction>> | null,
      formData: FormData
    ) => {
      const res = await createClientAction(prev, formData);
      if (res.ok) {
        setActionMessage({
          type: "success",
          text: `Client created (${res.data.email}). They will be required to change their password on first login.`,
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

      {showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Client Account</CardTitle>
            <CardDescription>
              The client will be forced to change this temporary password on
              their first login.
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                <Label htmlFor="client-name">Full name *</Label>
                <Input
                  id="client-name"
                  name="name"
                  required
                  placeholder="Jane Doe"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-email">Email *</Label>
                <Input
                  id="client-email"
                  name="email"
                  type="email"
                  required
                  placeholder="jane@acme.com"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-company">Company / Brand</Label>
                <Input
                  id="client-company"
                  name="company"
                  placeholder="Acme SaaS"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="client-telegram">Telegram handle</Label>
                <Input
                  id="client-telegram"
                  name="telegramHandle"
                  placeholder="@janedoe"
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

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create client"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {resetTarget ? (
        <Card>
          <CardHeader>
            <CardTitle>Reset Password: {resetTarget.name}</CardTitle>
            <CardDescription>
              Set a new temporary password. The client will be prompted to
              change it on next login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleResetPassword}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex flex-1 flex-col gap-1.5">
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
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busyId === resetTarget.id}>
                  Save password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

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
                    <th className="py-3 pr-4 font-medium">Company</th>
                    <th className="py-3 pr-4 font-medium">Telegram</th>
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
                      <td className="py-3 pr-4 text-muted">
                        {client.company || "—"}
                      </td>
                      <td className="py-3 pr-4 text-muted">
                        {client.telegram_handle || "—"}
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
