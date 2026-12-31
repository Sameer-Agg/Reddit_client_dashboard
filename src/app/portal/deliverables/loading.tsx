import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function ClientDeliverablesLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="h-8 w-44 animate-pulse rounded-[var(--radius)] bg-border" />
      <Card>
        <CardHeader>
          <div className="h-6 w-40 animate-pulse rounded-[var(--radius)] bg-border" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="h-10 w-full animate-pulse rounded-[var(--radius)] bg-border" />
          <div className="h-10 w-full animate-pulse rounded-[var(--radius)] bg-border" />
        </CardContent>
      </Card>
    </div>
  );
}
