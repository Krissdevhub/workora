import { getAdminReviewsList } from "@/app/actions/super-admin";
import { ReviewsModerationClientView } from "./ReviewsModerationClientView";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ rating?: string; isPublic?: string; search?: string; page?: string }>;
}) {
  const resolved = await searchParams;
  const isPublicVal =
    resolved.isPublic === "true" ? true : resolved.isPublic === "false" ? false : undefined;

  const data = await getAdminReviewsList({
    rating: resolved.rating ? parseInt(resolved.rating) : undefined,
    isPublic: isPublicVal,
    search: resolved.search,
    page: resolved.page ? parseInt(resolved.page) : 1,
  });

  return <ReviewsModerationClientView initialData={data} />;
}

