export default function ExhibitSkeleton() {
  return (
    <div className="pb-40 animate-pulse" aria-busy="true" aria-label="Loading exhibit">
      {/* QR Context Banner Skeleton */}
      <div className="fixed top-[60px] left-0 right-0 z-40 h-10 bg-primary-600/20 backdrop-blur-md" />

      {/* Hero Image Section Skeleton */}
      <div className="relative w-full h-[60vh] md:h-[70vh] lg:h-[75vh] skeleton rounded-none">
        {/* Hero Content Skeleton anchored to bottom */}
        <div className="absolute inset-x-0 bottom-0 px-6 pb-10 md:px-12 md:pb-14 lg:px-20">
          <div className="max-w-4xl space-y-5">
            {/* Badges row skeleton */}
            <div className="flex gap-2 mb-5">
              <div className="h-7 w-36 bg-white/20 rounded-full" />
              <div className="h-7 w-28 bg-white/20 rounded-full" />
              <div className="h-7 w-24 bg-white/20 rounded-full" />
            </div>

            {/* Title skeleton */}
            <div className="h-14 md:h-20 lg:h-24 w-3/4 bg-white/20 rounded-xl" />
            
            {/* Subtitle skeleton */}
            <div className="h-5 w-1/2 bg-white/20 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Main Content Area Skeleton */}
      <div className="max-w-3xl mx-auto px-6 md:px-8 py-14 md:py-20 space-y-16">
        
        {/* Description Skeleton */}
        <section className="space-y-4">
          <div className="h-4 w-32 skeleton rounded" />
          <div className="space-y-3 mt-4">
            <div className="h-6 w-full skeleton rounded-lg" />
            <div className="h-6 w-full skeleton rounded-lg" />
            <div className="h-6 w-11/12 skeleton rounded-lg" />
            <div className="h-6 w-4/5 skeleton rounded-lg" />
            <div className="h-6 w-3/4 skeleton rounded-lg" />
          </div>
        </section>

        {/* "Did You Know" Skeleton */}
        <section className="h-32 w-full skeleton rounded-3xl" />

        {/* Language Selector Skeleton */}
        <section className="space-y-4">
          <div className="h-3 w-28 skeleton rounded" />
          <div className="flex gap-3">
            <div className="h-12 w-28 skeleton rounded-full" />
            <div className="h-12 w-28 skeleton rounded-full" />
            <div className="h-12 w-28 skeleton rounded-full" />
          </div>
        </section>

        {/* Coming Soon Skeleton */}
        <section className="space-y-4">
          <div className="h-3 w-32 skeleton rounded" />
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-24 w-full skeleton rounded-2xl" />
            <div className="h-24 w-full skeleton rounded-2xl" />
          </div>
        </section>

      </div>
    </div>
  );
}
