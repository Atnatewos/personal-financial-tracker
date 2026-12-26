/**
 * @file apps/web/src/app/(app)/settings/page.jsx
 *
 * Settings screen — placeholder. Full implementation in Phase 4.
 */

import { SkeletonCard, Skeleton } from '@/components/ui';

export default function SettingsPage() {
  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <Skeleton className="h-10 w-40" />
      <SkeletonCard lines={3} />
      <SkeletonCard lines={3} />
      <SkeletonCard lines={2} />
    </div>
  );
}