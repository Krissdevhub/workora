"use client";

import { useState } from "react";
import { Plus, Package, Edit3, Trash2, Check, Clock, RefreshCw, DollarSign, Layers, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { saveFreelancerService, deleteFreelancerService, type FreelancerServiceInput } from "@/app/actions/freelancer";

interface ServicesViewProps {
  initialServices: any[];
}

export default function ServicesView({ initialServices }: ServicesViewProps) {
  const [services, setServices] = useState(initialServices);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Full-Stack Development");
  const [description, setDescription] = useState("");
  
  // Basic Package
  const [basicPrice, setBasicPrice] = useState(150);
  const [basicDays, setBasicDays] = useState(3);
  const [basicRevisions, setBasicRevisions] = useState(2);
  const [basicDesc, setBasicDesc] = useState("Core essential deliverable with full code documentation.");

  // Standard Package
  const [standardPrice, setStandardPrice] = useState(350);
  const [standardDays, setStandardDays] = useState(7);
  const [standardRevisions, setStandardRevisions] = useState(4);
  const [standardDesc, setStandardDesc] = useState("Complete end-to-end implementation with responsive UI and unit tests.");

  // Premium Package
  const [premiumPrice, setPremiumPrice] = useState(750);
  const [premiumDays, setPremiumDays] = useState(14);
  const [premiumRevisions, setPremiumRevisions] = useState(99);
  const [premiumDesc, setPremiumDesc] = useState("Turnkey enterprise solution with CI/CD, performance tuning, and 30-day post-launch support.");

  function openCreateModal() {
    setEditingServiceId(null);
    setTitle("");
    setCategory("Full-Stack Development");
    setDescription("");
    setBasicPrice(150);
    setBasicDays(3);
    setBasicRevisions(2);
    setBasicDesc("Core essential deliverable with full code documentation.");
    setStandardPrice(350);
    setStandardDays(7);
    setStandardRevisions(4);
    setStandardDesc("Complete end-to-end implementation with responsive UI and unit tests.");
    setPremiumPrice(750);
    setPremiumDays(14);
    setPremiumRevisions(99);
    setPremiumDesc("Turnkey enterprise solution with CI/CD, performance tuning, and 30-day post-launch support.");
    setIsModalOpen(true);
  }

  function openEditModal(srv: any) {
    setEditingServiceId(srv.id);
    setTitle(srv.title);
    setCategory(srv.category || "Full-Stack Development");
    setDescription(srv.description || "");
    
    if (srv.basicPackage) {
      setBasicPrice(srv.basicPackage.price || 150);
      setBasicDays(srv.basicPackage.deliveryDays || 3);
      setBasicRevisions(srv.basicPackage.revisions || 2);
      setBasicDesc(srv.basicPackage.description || "");
    }
    if (srv.standardPackage) {
      setStandardPrice(srv.standardPackage.price || 350);
      setStandardDays(srv.standardPackage.deliveryDays || 7);
      setStandardRevisions(srv.standardPackage.revisions || 4);
      setStandardDesc(srv.standardPackage.description || "");
    }
    if (srv.premiumPackage) {
      setPremiumPrice(srv.premiumPackage.price || 750);
      setPremiumDays(srv.premiumPackage.deliveryDays || 14);
      setPremiumRevisions(srv.premiumPackage.revisions || 99);
      setPremiumDesc(srv.premiumPackage.description || "");
    }
    setIsModalOpen(true);
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a service title.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: FreelancerServiceInput & { id?: string } = {
        id: editingServiceId || undefined,
        title: title.trim(),
        category,
        description: description.trim(),
        basicPackage: {
          name: "Basic",
          price: Number(basicPrice),
          deliveryDays: Number(basicDays),
          revisions: Number(basicRevisions),
          description: basicDesc.trim(),
          features: ["Source Code", "Basic Setup", "Standard Documentation"],
        },
        standardPackage: {
          name: "Standard",
          price: Number(standardPrice),
          deliveryDays: Number(standardDays),
          revisions: Number(standardRevisions),
          description: standardDesc.trim(),
          features: ["Source Code", "Testing Suite", "Custom Styling", "Responsive Layout"],
        },
        premiumPackage: {
          name: "Premium",
          price: Number(premiumPrice),
          deliveryDays: Number(premiumDays),
          revisions: Number(premiumRevisions),
          description: premiumDesc.trim(),
          features: ["Full Architecture", "Performance Audit", "CI/CD Pipeline", "Priority Support"],
        },
      };

      const res = await saveFreelancerService(payload);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(editingServiceId ? "Service listing updated!" : "New service listing published!");
        setIsModalOpen(false);
        // Refresh local state
        window.location.reload();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to save service.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteService(serviceId: string) {
    if (!confirm("Are you sure you want to remove this service listing?")) return;

    try {
      const res = await deleteFreelancerService(serviceId);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Service listing removed.");
        setServices((prev) => prev.filter((s) => s.id !== serviceId));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete service.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1915]">Services Marketplace</h1>
          <p className="text-sm text-[#7A7670]">
            Offer pre-packaged deliverables with tiered pricing (Basic, Standard, Premium) that clients can purchase directly.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={openCreateModal} className="self-start sm:self-auto">
          <Plus className="h-4 w-4 mr-1.5" /> Create Service Listing
        </Button>
      </div>

      {/* Services List */}
      {services.length === 0 ? (
        <div className="card p-12 text-center bg-white border border-[#E5E3DC] space-y-4">
          <div className="h-12 w-12 rounded-full bg-blue-50 text-[#1B3A6B] flex items-center justify-center mx-auto">
            <Package className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-[#1A1915]">No services listed yet</h3>
            <p className="text-xs text-[#7A7670]">
              Create packaged offerings with predefined scope, turnaround times, and pricing to attract clients who prefer fixed-scope solutions.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4 mr-1.5" /> Create Your First Service
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((srv) => (
            <div
              key={srv.id}
              className="card bg-white border border-[#E5E3DC] hover:border-[#1B3A6B]/40 transition-all shadow-xs flex flex-col justify-between"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="blue" size="sm">
                    {srv.category}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(srv)}
                      className="p-1 rounded text-gray-500 hover:text-[#1B3A6B] transition-colors"
                      title="Edit Service"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteService(srv.id)}
                      className="p-1 rounded text-gray-500 hover:text-red-700 transition-colors"
                      title="Delete Service"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#1A1915] line-clamp-2">
                  {srv.title}
                </h3>

                {srv.description && (
                  <p className="text-xs text-[#4A4740] line-clamp-2">
                    {srv.description}
                  </p>
                )}

                {/* 3 Tier Pricing Cards Preview */}
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E5E3DC] text-center">
                  <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                    <span className="text-[10px] uppercase font-bold text-gray-500 block">Basic</span>
                    <span className="text-sm font-extrabold text-[#1A1915]">
                      ${srv.basicPackage?.price || 0}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {srv.basicPackage?.deliveryDays || 1}d delivery
                    </span>
                  </div>

                  <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
                    <span className="text-[10px] uppercase font-bold text-blue-800 block">Standard</span>
                    <span className="text-sm font-extrabold text-[#1B3A6B]">
                      ${srv.standardPackage?.price || 0}
                    </span>
                    <span className="text-[10px] text-blue-700 block">
                      {srv.standardPackage?.deliveryDays || 3}d delivery
                    </span>
                  </div>

                  <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-emerald-800 block">Premium</span>
                    <span className="text-sm font-extrabold text-emerald-900">
                      ${srv.premiumPackage?.price || 0}
                    </span>
                    <span className="text-[10px] text-emerald-700 block">
                      {srv.premiumPackage?.deliveryDays || 7}d delivery
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-50 border-t border-[#E5E3DC] flex items-center justify-between text-xs text-[#7A7670]">
                <span>Status: Active</span>
                <button
                  onClick={() => openEditModal(srv)}
                  className="font-semibold text-[#1B3A6B] hover:underline"
                >
                  Manage Packages &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create / Edit Service Listing */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-xl border border-gray-200 my-8">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#1A1915]">
                  {editingServiceId ? "Edit Service Offering" : "Create New Packaged Service"}
                </h3>
                <p className="text-xs text-[#7A7670]">
                  Configure your 3-tier service packages with pricing, scope, and delivery guarantees.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-5">
              {/* General Details */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">
                    Service Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Full-Stack Next.js Web Application with Supabase"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#1B3A6B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white"
                    >
                      <option value="Full-Stack Development">Full-Stack Development</option>
                      <option value="Frontend & UI Engineering">Frontend & UI Engineering</option>
                      <option value="Backend & Database Architecture">Backend & Database Architecture</option>
                      <option value="Mobile App Development">Mobile App Development</option>
                      <option value="DevOps & Cloud Infrastructure">DevOps & Cloud Infrastructure</option>
                      <option value="UI/UX & Product Design">UI/UX & Product Design</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1">
                      Brief Description
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="High-level overview of what this service solves."
                      className="w-full text-xs p-2.5 rounded-lg border border-gray-300"
                    />
                  </div>
                </div>
              </div>

              {/* 3 Tier Package Configuration */}
              <div className="space-y-4 pt-3 border-t">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-[#1B3A6B]" /> Tiered Packages
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Basic */}
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2 text-xs">
                    <span className="font-bold text-gray-900 block">1. Basic Package</span>
                    <div>
                      <label className="text-[10px] font-semibold text-gray-600 block">Price (USD)</label>
                      <input
                        type="number"
                        min="10"
                        value={basicPrice}
                        onChange={(e) => setBasicPrice(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-gray-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-gray-600 block">Delivery (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={basicDays}
                        onChange={(e) => setBasicDays(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-gray-600 block">Revisions</label>
                      <input
                        type="number"
                        min="0"
                        value={basicRevisions}
                        onChange={(e) => setBasicRevisions(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-gray-600 block">Scope</label>
                      <textarea
                        rows={2}
                        value={basicDesc}
                        onChange={(e) => setBasicDesc(e.target.value)}
                        className="w-full p-1.5 rounded border border-gray-300 text-[11px]"
                      />
                    </div>
                  </div>

                  {/* Standard */}
                  <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2 text-xs">
                    <span className="font-bold text-blue-900 block">2. Standard Package</span>
                    <div>
                      <label className="text-[10px] font-semibold text-blue-800 block">Price (USD)</label>
                      <input
                        type="number"
                        min="20"
                        value={standardPrice}
                        onChange={(e) => setStandardPrice(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-blue-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-blue-800 block">Delivery (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={standardDays}
                        onChange={(e) => setStandardDays(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-blue-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-blue-800 block">Revisions</label>
                      <input
                        type="number"
                        min="0"
                        value={standardRevisions}
                        onChange={(e) => setStandardRevisions(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-blue-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-blue-800 block">Scope</label>
                      <textarea
                        rows={2}
                        value={standardDesc}
                        onChange={(e) => setStandardDesc(e.target.value)}
                        className="w-full p-1.5 rounded border border-blue-300 text-[11px]"
                      />
                    </div>
                  </div>

                  {/* Premium */}
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2 text-xs">
                    <span className="font-bold text-emerald-900 block">3. Premium Package</span>
                    <div>
                      <label className="text-[10px] font-semibold text-emerald-800 block">Price (USD)</label>
                      <input
                        type="number"
                        min="50"
                        value={premiumPrice}
                        onChange={(e) => setPremiumPrice(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-emerald-300 font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-emerald-800 block">Delivery (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={premiumDays}
                        onChange={(e) => setPremiumDays(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-emerald-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-emerald-800 block">Revisions</label>
                      <input
                        type="number"
                        min="0"
                        value={premiumRevisions}
                        onChange={(e) => setPremiumRevisions(Number(e.target.value))}
                        className="w-full p-1.5 rounded border border-emerald-300"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-emerald-800 block">Scope</label>
                      <textarea
                        rows={2}
                        value={premiumDesc}
                        onChange={(e) => setPremiumDesc(e.target.value)}
                        className="w-full p-1.5 rounded border border-emerald-300 text-[11px]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      Saving...
                    </>
                  ) : (
                    "Publish Service Listing"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

