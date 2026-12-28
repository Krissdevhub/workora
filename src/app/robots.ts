import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://weyvora.com";

  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/how-it-works",
        "/browse-projects",
        "/freelancers",
        "/categories",
        "/assessments",
        "/pricing",
        "/about",
        "/contact",
        "/help",
        "/faq",
        "/terms",
        "/privacy",
        "/cookies",
        "/guidelines",
        "/verify/certificate/*",
      ],
      disallow: [
        "/dashboard/*",
        "/onboarding/*",
        "/admin/*",
        "/api/*",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

