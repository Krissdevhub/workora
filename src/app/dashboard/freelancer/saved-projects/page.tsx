import { Metadata } from "next";
import Link from "next/link";
import { getSavedProjects } from "@/app/actions/freelancer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SavedProjectCard } from "./SavedProjectCard";
import {
  Bookmark,
  Search,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Saved Projects | WEYVORA Freelancer",
  description: "Review and manage your bookmarked client opportunities.",
};

export const dynamic = "force-dynamic";

export default async function FreelancerSavedProjectsPage() {
  const { data: savedProjects = [] } = await getSavedProjects();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1915]">
              Saved Projects
            </h1>
            <Badge variant="blue" size="md">
              {savedProjects.length} Bookmarked
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#7A7670] mt-1">
            Keep track of promising client opportunities and submit proposals before deadlines expire.
          </p>
        </div>

        <Link href="/dashboard/freelancer/projects">
          <Button variant="primary" size="sm">
            <Search className="h-3.5 w-3.5 mr-1.5" /> Explore Marketplace
          </Button>
        </Link>
      </div>

      {savedProjects.length === 0 ? (
        <div className="card p-12 bg-white border border-[#E5E3DC] text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1B3A6B]">
            <Bookmark className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1A1915]">
              No saved projects yet
            </h2>
            <p className="text-xs text-[#7A7670] max-w-sm mx-auto mt-1">
              Click the bookmark icon on any project listing to save it here for quick access later.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/dashboard/freelancer/projects">
              <Button variant="primary" size="sm">
                Browse Marketplace Projects
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {savedProjects.map((project: any) => (
            <SavedProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}

