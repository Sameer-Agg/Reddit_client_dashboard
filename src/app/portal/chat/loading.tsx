import { Card, CardContent } from "@/components/ui/card";

export default function ClientChatLoading() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-[var(--radius)] bg-border" />
      <Card>
        <CardContent className="h-96 animate-pulse bg-border/30 p-6" />
      </Card>
    </div>
  );
}
