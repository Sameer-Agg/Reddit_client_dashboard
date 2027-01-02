"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  FileText,
  FileUp,
  Send,
  Upload,
  X,
} from "lucide-react";
import {
  createClientTaskAction,
  createTaskUploadUrlAction,
} from "@/features/tasks/actions";
import type { TaskType } from "@/features/tasks/queries";
import {
  ALLOWED_TASK_MIME_TYPES,
  MAX_TASK_FILE_BYTES,
} from "@/features/tasks/schemas";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none";

export function UploadTaskModalButton({
  projects,
  buttonLabel = "Upload Task / PDF",
  variant = "outline",
  onCreated,
}: {
  projects: { id: string; brand_name: string }[];
  buttonLabel?: string;
  variant?: "outline" | "primary";
  onCreated?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const [projectId, setProjectId] = React.useState(projects[0]?.id ?? "");
  const [taskType, setTaskType] = React.useState<TaskType>("comment_idea");
  const [title, setTitle] = React.useState("");
  const [subreddit, setSubreddit] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [attachmentPath, setAttachmentPath] = React.useState("");
  const [attachmentName, setAttachmentName] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const effectiveProjectId = projectId || projects[0]?.id || "";

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (
      !ALLOWED_TASK_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_TASK_MIME_TYPES)[number]
      )
    ) {
      setError("Please upload a PDF, PNG, JPEG, or WebP file.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_TASK_FILE_BYTES) {
      setError("File must be 10 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (!effectiveProjectId) {
      setError("No active campaign found.");
      return;
    }

    setUploading(true);
    try {
      const prep = await createTaskUploadUrlAction({
        projectId: effectiveProjectId,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
      });

      if (!prep.ok) {
        setError(prep.error.message);
        return;
      }

      const uploadRes = await fetch(prep.data.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!uploadRes.ok) {
        setError("Failed to upload file. Please try again.");
        return;
      }

      setAttachmentPath(prep.data.path);
      setAttachmentName(file.name);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!effectiveProjectId) {
      setError("No active campaign found.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createClientTaskAction({
        projectId: effectiveProjectId,
        taskType,
        title,
        subreddit,
        details,
        attachmentPath: attachmentPath || undefined,
        attachmentName: attachmentName || undefined,
      });

      if (!res.ok) {
        setError(res.error.message);
        return;
      }

      setTitle("");
      setSubreddit("");
      setDetails("");
      setAttachmentPath("");
      setAttachmentName("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccess("Submitted! Our team can see it now.");
      router.refresh();
      onCreated?.();
      setTimeout(() => {
        setOpen(false);
        setSuccess(null);
      }, 650);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setSuccess(null);
          setOpen(true);
        }}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-all",
          variant === "primary"
            ? "kl-gradient-bg text-white shadow-md shadow-[#e9372f]/20 hover:opacity-95"
            : "border border-border bg-background text-foreground hover:border-[#ed774e]"
        )}
      >
        <FileUp
          className={cn(
            "h-3.5 w-3.5",
            variant === "primary" ? "text-white" : "text-[#ed774e]"
          )}
          aria-hidden="true"
        />
        {buttonLabel}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-task-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e9372f] via-[#ed774e] to-[#e2ba8e]" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="upload-task-modal-title"
                  className="text-lg font-bold text-foreground"
                >
                  Upload Task, Idea or PDF
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Share what you want us to post or comment on.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {projects.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No active campaign found for your account yet.
              </p>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="mt-5 flex flex-col gap-4"
              >
                {projects.length > 1 ? (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="modal-task-project"
                      className="text-xs font-semibold text-foreground"
                    >
                      Campaign
                    </label>
                    <select
                      id="modal-task-project"
                      value={effectiveProjectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className={inputClass}
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.brand_name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-foreground">
                    Type
                  </span>
                  <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-border bg-background p-1 sm:grid-cols-3">
                    {(
                      [
                        { value: "comment_idea", label: "Comment Idea" },
                        { value: "post_idea", label: "Post Idea" },
                        { value: "general_task", label: "Task / PDF" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTaskType(opt.value)}
                        className={cn(
                          "cursor-pointer rounded-md px-2.5 py-2 text-xs font-semibold transition-colors",
                          taskType === opt.value
                            ? "bg-[#e9372f] text-white"
                            : "text-muted hover:text-foreground"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="modal-task-title"
                    className="text-xs font-semibold text-foreground"
                  >
                    Title / Summary *
                  </label>
                  <input
                    id="modal-task-title"
                    required
                    minLength={3}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Mention our tool in r/saas thread"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="modal-task-subreddit"
                    className="text-xs font-semibold text-foreground"
                  >
                    Subreddit or Target Thread URL (Optional)
                  </label>
                  <input
                    id="modal-task-subreddit"
                    value={subreddit}
                    onChange={(e) => setSubreddit(e.target.value)}
                    placeholder="r/saas or https://reddit.com/r/..."
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="modal-task-details"
                    className="text-xs font-semibold text-foreground"
                  >
                    Idea / Talking Points
                  </label>
                  <textarea
                    id="modal-task-details"
                    rows={4}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Write your idea, key points, tone, or instructions for our team..."
                    className="min-h-[100px] w-full resize-none rounded-lg border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-foreground">
                    Attach PDF Brief or Screenshot (Optional, max 10 MB)
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {attachmentName ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-2 text-xs text-[#10b981]">
                      <span className="inline-flex min-w-0 items-center gap-2 truncate font-medium">
                        <FileText className="h-4 w-4 shrink-0" />
                        <span className="truncate">{attachmentName}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentPath("");
                          setAttachmentName("");
                          if (fileInputRef.current)
                            fileInputRef.current.value = "";
                        }}
                        className="cursor-pointer rounded p-0.5 hover:bg-black/10"
                        aria-label="Remove attachment"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-3 text-xs font-semibold text-muted transition-colors hover:border-primary hover:text-foreground disabled:opacity-60"
                    >
                      <Upload className="h-4 w-4 text-primary" />
                      {uploading
                        ? "Uploading file..."
                        : "Click to upload PDF, PNG, or JPEG"}
                    </button>
                  )}
                </div>

                {error ? (
                  <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    {error}
                  </p>
                ) : null}
                {success ? (
                  <p className="inline-flex items-center gap-2 rounded-lg border border-[#10b981]/30 bg-[#10b981]/10 px-3 py-2 text-xs text-[#10b981]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {success}
                  </p>
                ) : null}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting || uploading}>
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    {submitting ? "Submitting..." : "Submit Task"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
