import { Mail, Building2, ShieldAlert } from "lucide-react";

export const metadata = {
  title: "Contact Us | WEYVORA",
  description:
    "Get in touch with WEYVORA support, enterprise partnerships, compliance, or dispute resolution teams.",
};

export default function ContactPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-gray-50 py-12 md:py-16">
        <div className="container-weyvora">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block">
              Support & Partnerships
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
              Get in Touch
            </h1>
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              Have questions about projects, skill evaluations, or billing? Our team responds within 12 business hours.
            </p>
          </div>
        </div>
      </div>

      <div className="container-weyvora py-12 max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Contact Details */}
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 p-5 bg-white">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-900 mb-1">
                <Mail className="h-4 w-4 text-blue-700" /> General Support
              </div>
              <p className="text-xs text-gray-500">support@weyvora.com</p>
            </div>

            <div className="rounded-xl border border-gray-200 p-5 bg-white">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-900 mb-1">
                <Building2 className="h-4 w-4 text-blue-700" /> Enterprise Hiring
              </div>
              <p className="text-xs text-gray-500">enterprise@weyvora.com</p>
            </div>

            <div className="rounded-xl border border-gray-200 p-5 bg-white">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-900 mb-1">
                <ShieldAlert className="h-4 w-4 text-amber-700" /> Trust & Compliance
              </div>
              <p className="text-xs text-gray-500">compliance@weyvora.com</p>
            </div>
          </div>

          {/* Contact Form */}
          <div className="md:col-span-2 rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Send an Inquiry</h2>
            <form className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Alex Morgan"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="alex@domain.com"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                <select className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-blue-500 cursor-pointer" required>
                  <option value="support">General Support / Account Inquiry</option>
                  <option value="enterprise">Enterprise Custom Contracting</option>
                  <option value="assessment">Skill Assessment Question</option>
                  <option value="billing">Milestones & Financial Accounting</option>
                  <option value="dispute">Contract Mediation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Summary of inquiry"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Detailed Message</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide all relevant details, project links, or questions..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-colors"
                />
              </div>

              <button
                type="submit"
                className="py-2.5 px-5 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer"
                style={{ backgroundColor: "#1B3A6B" }}
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
