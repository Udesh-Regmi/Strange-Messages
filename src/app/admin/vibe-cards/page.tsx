import { AppShell } from "@/components/layout/AppShell";
import { VibeModerationQueue } from "@/components/admin/VibeModerationQueue";
import { copy } from "@/config/copy";
import { isCurrentUserAdmin } from "@/modules/safety/session";

export const metadata = {
  title: "Vibe Card approvals",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const C = copy.adminVibeModeration;

export default async function AdminVibeCardsPage() {
  const admin = await isCurrentUserAdmin();
  if (!admin) {
    return (
      <AppShell>
        <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
          <div className="max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-card">
            <h1 className="font-display text-h2 text-foreground">{copy.adminHub.notAdminTitle}</h1>
            <p className="mt-2 text-small leading-6 text-muted-foreground">{copy.adminHub.notAdminBody}</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <main className="container-page py-10 sm:py-14">
        <h1 className="text-balance font-display text-h1 text-foreground">{C.title}</h1>
        <p className="mt-3 max-w-xl text-small leading-6 text-muted-foreground">{C.body}</p>
        <div className="mt-8">
          <VibeModerationQueue />
        </div>
      </main>
    </AppShell>
  );
}
