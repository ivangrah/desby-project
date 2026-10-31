// Squelettes de chargement : même forme que le contenu final, avec un reflet qui passe
export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-lg bg-vert-soft/70 ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
  </div>
);

export const SkeletonCard = ({ lines = 3 }) => (
  <div className="card space-y-3">
    <div className="flex items-center gap-3">
      <Skeleton className="h-12 w-12 !rounded-xl" />
      <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
    </div>
    {[...Array(lines)].map((_, i) => <Skeleton key={i} className={`h-3 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />)}
  </div>
);

export const SkeletonList = ({ count = 4 }) => (
  <div className="space-y-4">{[...Array(count)].map((_, i) => <SkeletonCard key={i} />)}</div>
);

export const SkeletonTable = ({ rows = 6, cols = 5 }) => (
  <div className="space-y-3 p-2">
    {[...Array(rows)].map((_, r) => (
      <div key={r} className="flex gap-4">{[...Array(cols)].map((_, c) => <Skeleton key={c} className="h-5 flex-1" />)}</div>
    ))}
  </div>
);

export const SkeletonStats = ({ count = 4 }) => (
  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
    {[...Array(count)].map((_, i) => (
      <div key={i} className="card space-y-4"><Skeleton className="h-11 w-11 !rounded-xl" /><Skeleton className="h-9 w-1/2" /><Skeleton className="h-3 w-2/3" /></div>
    ))}
  </div>
);

export default Skeleton;
