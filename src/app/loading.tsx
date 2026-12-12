import { Skeleton } from "@/components/ui/skeleton";

export default function LoadingPage() {
  return (
    <div className="container-page space-y-6 py-14" aria-busy="true">
      <Skeleton className="h-10 w-1/2 rounded-lg" />
      <Skeleton className="h-5 w-2/3 rounded-lg" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
