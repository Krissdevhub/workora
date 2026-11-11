import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://workora.com";

  const staticRoutes = [
    "",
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
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  const categoryRoutes = [
    "web-development",
    "mobile-development",
    "ui-ux-design",
    "data-science-ai",
    "devops-cloud",
    "digital-marketing",
    "content-writing",
    "video-animation",
    "graphic-design",
    "blockchain",
  ].map((slug) => ({
    url: `${baseUrl}/browse-projects?category=${slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes];
}

