export const metadata = {
  title: "Privacy Policy | Workora Legal",
  description: "Workora's commitment to user data privacy, GDPR, CCPA compliance, and secure handling of professional credentials.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-workora max-w-3xl">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Data Protection
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Privacy Policy
          </h1>
          <p className="text-xs text-gray-400 mt-1">Effective Date: November 02, 2026</p>
        </div>
      </div>

      <div className="container-workora max-w-3xl py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-10 space-y-8 text-xs sm:text-sm text-gray-600 leading-relaxed shadow-xs">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">1. Data Minimization Principles</h2>
            <p>
              Workora complies with global data privacy frameworks including the General Data Protection Regulation (GDPR) and California Consumer Privacy Act (CCPA). We only collect information necessary to operate the talent marketplace, administer skill assessments, and ensure project collaboration.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">2. Information We Collect</h2>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Account Identifiers:</strong> Name, verified email address, encrypted authentication hashes.</li>
              <li><strong>Profile Information:</strong> Professional headlines, portfolios, skill histories, timezones, and hourly rate preferences.</li>
              <li><strong>Verification Records:</strong> Government identification documents (stored encrypted and accessible only by compliance personnel).</li>
              <li><strong>Assessment Telemetry:</strong> Session start times, response durations, and cryptographic certificate IDs.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">3. How Information is Used</h2>
            <p>
              We do not sell, rent, or monetize your personal information to third-party data brokers. Profile data and public certificates are visible only as explicitly designated by the user in profile visibility controls.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">4. User Rights & Data Deletion</h2>
            <p>
              You maintain the right to request a complete export of your personal data or permanent erasure of your account and ledger logs, subject to statutory record-retention requirements under applicable commercial law.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
