import { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFreelancerContracts } from "@/app/actions/freelancer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Search,
  DollarSign,
  Building2,
  ExternalLink,
} from "lucide-react";

export const metadata: Metadata = {
  title: "My Contracts & Engagements | WEYVORA",
  description: "View active and completed freelance contracts, milestone statuses, and escrow protections.",
};

export const dynamic = "force-dynamic";

export default async function FreelancerContractsPage() {
  const { data: contracts = [], error } = await getFreelancerContracts();

  const contractsList = contracts || [];

  const activeContracts = contractsList.filter(
    (c: any) => c.status === "active" || c.status === "in_progress"
  );
  const completedContracts = contractsList.filter(
    (c: any) => c.status === "completed"
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
              My Contracts &amp; Engagements
            </h1>
            <Badge variant="green" size="md">
              <ShieldCheck className="h-3.5 w-3.5 mr-1 text-green-600" />
              Escrow Secured
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Track active client engagements, submit milestone deliverables, and inspect verified escrow funding.
          </p>
        </div>

        <Link href="/dashboard/freelancer/projects">
          <Button variant="primary" size="sm">
            <Search className="h-3.5 w-3.5 mr-1.5" /> Find More Projects
          </Button>
        </Link>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Active Contracts
          </span>
          <span className="text-2xl font-extrabold text-[#1B3A6B]">
            {activeContracts.length}
          </span>
          <span className="text-[11px] text-[#7A7670] block mt-1">
            In progress or funded
          </span>
        </div>

        <div className="card p-5 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Completed Engagements
          </span>
          <span className="text-2xl font-extrabold text-[#1A7A4A]">
            {completedContracts.length}
          </span>
          <span className="text-[11px] text-[#7A7670] block mt-1">
            Settled and reviewed
          </span>
        </div>

        <div className="card p-5 bg-white border border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#7A7670] block mb-1">
            Platform Take-Rate
          </span>
          <span className="text-2xl font-extrabold text-[#1A1915]">
            Flat 5.0%
          </span>
          <span className="text-[11px] text-[#1A7A4A] block mt-1 font-semibold">
            95% net credited directly to your ledger
          </span>
        </div>
      </div>

      {/* Contracts List */}
      {contractsList.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1B3A6B]">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              No active contracts found
            </h2>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto mt-1">
              When a client accepts your submitted proposal and initiates an escrow-funded milestone, your formal contract will appear here.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/dashboard/freelancer/projects">
              <Button variant="primary" size="sm">
                Browse Live Client Projects
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {contractsList.map((contract: any) => {
            const clientName =
              contract.client?.company_name ||
              contract.client?.full_name ||
              "Enterprise Client";

            const totalAmount = Number(contract.total_amount || 0);
            const netAmount = Number(contract.freelancer_amount || totalAmount * 0.95);
            const currency = contract.currency || "USD";

            const milestones = contract.milestones || [];
            const fundedMilestones = milestones.filter(
              (m: any) => m.status === "funded" || m.status === "in_progress"
            );
            const submittedMilestones = milestones.filter(
              (m: any) => m.status === "submitted"
            );
            const approvedMilestones = milestones.filter(
              (m: any) => m.status === "approved"
            );

            return (
              <div
                key={contract.id}
                className="card p-6 bg-white border border-[#E5E3DC] hover:border-[#1B3A6B] transition-colors shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        contract.status === "active" || contract.status === "in_progress"
                          ? "green"
                          : contract.status === "completed"
                          ? "blue"
                          : contract.status === "disputed"
                          ? "red"
                          : "neutral"
                      }
                      size="sm"
                      className="capitalize"
                    >
                      {contract.status?.replace("_", " ")}
                    </Badge>

                    <span className="text-xs font-semibold text-[#1A1915] flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-[#7A7670]" />
                      {clientName}
                    </span>

                    {contract.client?.country && (
                      <>
                        <span className="text-xs text-[#7A7670]">•</span>
                        <span className="text-xs text-[#7A7670]">{contract.client.country}</span>
                      </>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-[#1A1915]">
                    <Link
                      href={`/dashboard/freelancer/contracts/${contract.id}`}
                      className="hover:text-[#1B3A6B] transition-colors"
                    >
                      {contract.title}
                    </Link>
                  </h2>

                  {contract.description && (
                    <p className="text-xs text-[#7A7670] line-clamp-2">
                      {contract.description}
                    </p>
                  )}

                  {/* Milestones status tracker */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A7670] pt-1">
                    <span>
                      Total Milestones: <strong className="text-[#1A1915]">{milestones.length}</strong>
                    </span>
                    <span>•</span>
                    <span className="text-[#1B3A6B] font-semibold">
                      {fundedMilestones.length} Funded in Escrow
                    </span>
                    {submittedMilestones.length > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-amber-700 font-semibold">
                          {submittedMilestones.length} Under Review
                        </span>
                      </>
                    )}
                    {approvedMilestones.length > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-[#1A7A4A] font-semibold">
                          {approvedMilestones.length} Approved &amp; Settled
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="md:text-right shrink-0 flex flex-col md:items-end justify-between border-t md:border-t-0 pt-4 md:pt-0 border-[#E5E3DC] gap-3">
                  <div>
                    <span className="text-xs text-[#7A7670] block">Your Net Earnings (95%)</span>
                    <span className="text-xl font-black text-[#1A7A4A]">
                      ${netAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{" "}
                      <span className="text-xs font-normal text-[#7A7670]">{currency}</span>
                    </span>
                    <span className="text-[11px] text-[#7A7670] block">
                      Contract Value: ${totalAmount.toLocaleString()} {currency}
                    </span>
                  </div>

                  <Link href={`/dashboard/freelancer/contracts/${contract.id}`}>
                    <Button variant="primary" size="sm" className="w-full md:w-auto">
                      View Milestones &amp; Submit Work <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

