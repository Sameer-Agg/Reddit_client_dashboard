export function BrandPageLoader({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
        <span className="h-2.5 w-2.5 rounded-full kl-gradient-bg" />
      </div>
      <p className="font-mono text-xs font-medium text-muted">{label}</p>
    </div>
  );
}
