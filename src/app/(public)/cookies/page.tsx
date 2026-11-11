export const metadata = {
  title: "Cookie Policy | Workora",
  description: "Explanation of essential, functional, and analytical cookies utilized across the Workora platform.",
};

export default function CookiePolicyPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora max-w-3xl">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Browser Storage
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Cookie Policy
          </h1>
          <p className="text-xs text-gray-400 mt-1">Effective Date: November 02, 2026</p>
        </div>
      </div>

      <div className="container-workora max-w-3xl py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-10 space-y-6 text-xs sm:text-sm text-gray-600 leading-relaxed shadow-xs">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">1. What are Cookies?</h2>
            <p>
              Cookies are small alphanumeric files placed on your device to maintain secure session state, remember language and currency preferences, and protect against CSRF attacks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">2. Essential Cookies</h2>
            <p>
              These cookies are strictly necessary for the platform to function. They handle authentication sessions, prevent fraud, and enforce security policies. You cannot disable essential cookies without breaking core site functionality.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">3. Managing Preferences</h2>
            <p>
              You can adjust cookie settings via your browser preferences. Note that blocking essential cookies will prevent logging in to your client or freelancer dashboard.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
