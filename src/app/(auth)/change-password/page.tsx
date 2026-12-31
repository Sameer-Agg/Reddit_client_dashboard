import { ShieldAlert } from "lucide-react";
import { requireAuth } from "@/features/auth/session";
import { logoutAction } from "@/features/auth/actions";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export default async function ChangePasswordPage() {
  const { profile, email } = await requireAuth({
    allowPasswordChangePending: true,
  });

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-[var(--radius)] border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Password change required</span>
          </div>
          <CardTitle>Set your personal password</CardTitle>
          <CardDescription>
            Signed in as <strong>{profile.name}</strong> ({email}). You must
            replace your temporary password before continuing.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ChangePasswordForm />
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" className="w-full">
              Sign out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
