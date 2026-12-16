import { CardSkeleton, Skeleton } from "@/components/ui";

export default function GlobalLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Relax page"
      className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" rounded="md" />
        <Skeleton className="h-10 w-3/4 max-w-xl" rounded="md" />
        <Skeleton className="h-5 w-full max-w-2xl" rounded="md" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}
