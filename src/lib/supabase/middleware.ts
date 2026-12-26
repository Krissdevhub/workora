import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Auth pages - redirect to dashboard if already logged in
  const authPages = ["/login", "/signup", "/forgot-password"];
  if (user && authPages.includes(path)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protected routes (Marketplace is strictly protected inside freelancer workspace!)
  const protectedRoutes = [
    "/dashboard",
    "/onboarding",
    "/pending-review",
    "/admin",
    "/super-admin",
    "/browse-projects",
  ];
  const isProtected = protectedRoutes.some((route) => path === route || path.startsWith(route + "/"));

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (path === "/browse-projects" || path.startsWith("/browse-projects/")) {
      url.searchParams.set("redirectTo", "/dashboard/freelancer/projects");
    } else {
      url.searchParams.set("redirectTo", path);
    }
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
