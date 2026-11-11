export default function ClientProfileLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="border-b border-gray-200 pb-5 space-y-2">
        <div className="h-7 w-64 bg-gray-200 rounded-lg" />
        <div className="h-4 w-96 bg-gray-100 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Skeleton */}
        <div className="lg:col-span-2 space-y-6">
          {/* Strength Bar */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <div className="flex justify-between">
              <div className="h-4 w-32 bg-gray-200 rounded" />
              <div className="h-4 w-16 bg-gray-200 rounded" />
            </div>
            <div className="h-2 w-full bg-gray-100 rounded-full" />
          </div>

          {/* Representative Card Skeleton */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
            <div className="h-5 w-48 bg-gray-200 rounded" />
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-gray-200" />
              <div className="space-y-2">
                <div className="h-8 w-28 bg-gray-200 rounded-lg" />
                <div className="h-3 w-48 bg-gray-100 rounded" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-10 bg-gray-100 rounded-lg" />
            </div>
          </div>

          {/* Company Card Skeleton */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
            <div className="h-5 w-48 bg-gray-200 rounded" />
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-xl bg-gray-200" />
              <div className="space-y-2">
                <div className="h-8 w-36 bg-gray-200 rounded-lg" />
                <div className="h-3 w-48 bg-gray-100 rounded" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-24 sm:col-span-2 bg-gray-100 rounded-lg" />
            </div>
          </div>
        </div>

        {/* Right Preview Skeleton */}
        <div>
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <div className="h-4 w-32 bg-gray-200 rounded" />
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-full bg-gray-200" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="h-12 bg-gray-100 rounded-lg" />
              <div className="h-12 bg-gray-100 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

