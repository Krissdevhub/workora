"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { signUpSchema, signInSchema } from "@/lib/validations";

export async function signUp(formData: FormData) {
  const raw = {
    full_name: formData.get("full_name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    confirm_password: formData.get("confirm_password") as string,
    terms_accepted: formData.get("terms_accepted") === "on",
  };

  const validated = signUpSchema.safeParse(raw);
  if (!validated.success) {
    return {
      error: validated.error.errors[0].message,
      data: null,
    };
  }

  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  let userId: string | null = null;

  // Create user using adminClient with auto email_confirm to bypass email rate limits
  const { data: createData, error: createError } = await adminClient.auth.admin.createUser({
    email: validated.data.email,
    password: validated.data.password,
    email_confirm: true,
    user_metadata: {
      full_name: validated.data.full_name,
    },
  });

  if (createError) {
    // If admin creation fails (e.g. user already exists), attempt standard sign up
    const { data: fallbackData, error: fallbackErr } = await supabase.auth.signUp({
      email: validated.data.email,
      password: validated.data.password,
      options: {
        data: {
          full_name: validated.data.full_name,
        },
      },
    });

    if (fallbackErr) {
      return { error: fallbackErr.message, data: null };
    }
    userId = fallbackData.user?.id || null;
  } else {
    userId = createData.user?.id || null;
  }

  if (userId) {
    // Upsert user record in public users table using adminClient to avoid RLS recursion
    const { error: dbError } = await adminClient.from("users").upsert(
      {
        id: userId,
        email: validated.data.email,
        onboarding_step: 0,
        onboarding_completed: false,
        profile_status: "incomplete",
      },
      { onConflict: "id" }
    );

    if (dbError) {
      console.error("Failed to create user record:", dbError);
    }

    // Auto sign in to establish browser session cookies immediately
    await supabase.auth.signInWithPassword({
      email: validated.data.email,
      password: validated.data.password,
    });
  }

  revalidatePath("/", "layout");
  return { error: null, data: { userId } };
}

export async function signIn(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const validated = signInSchema.safeParse(raw);
  if (!validated.success) {
    return { error: validated.error.errors[0].message, redirectTo: null };
  }

  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email: validated.data.email,
    password: validated.data.password,
  });

  if (error) {
    if (error.message.includes("Invalid login credentials")) {
      return { error: "Invalid email or password. Please try again.", redirectTo: null };
    }
    if (error.message.includes("Email not confirmed")) {
      return { error: "Please verify your email address before signing in.", redirectTo: null };
    }
    return { error: error.message, redirectTo: null };
  }

  if (!authData.user) {
    return { error: "Authentication failed. No user found.", redirectTo: null };
  }

  // Fetch existing profile and role using adminClient to bypass RLS recursion on users
  let { data: userProfile } = await adminClient
    .from("users")
    .select("role, onboarding_completed, onboarding_step, profile_status, is_active")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (!userProfile) {
    // If record is missing in users table, insert it
    const { data: newRecord } = await adminClient
      .from("users")
      .insert({
        id: authData.user.id,
        email: authData.user.email,
        onboarding_step: 0,
        onboarding_completed: false,
        profile_status: "incomplete",
      })
      .select("role, onboarding_completed, onboarding_step, profile_status, is_active")
      .single();
    userProfile = newRecord;
  }

  // Determine redirection target based on role, onboarding status, and Super Admin approval
  let redirectTo = "/dashboard";
  if (!userProfile?.role) {
    redirectTo = "/onboarding";
  } else if (userProfile.role === "admin") {
    redirectTo = "/super-admin";
  } else if (!userProfile.onboarding_completed) {
    redirectTo =
      userProfile.role === "client" ? "/onboarding/client" : "/onboarding/freelancer";
  } else if (userProfile.profile_status !== "active" || userProfile.is_active === false) {
    redirectTo = "/pending-review";
  } else {
    // Approved profile: Client -> /dashboard/client, Freelancer -> /dashboard/freelancer
    redirectTo =
      userProfile.role === "client" ? "/dashboard/client" : "/dashboard/freelancer";
  }

  revalidatePath("/", "layout");
  return { error: null, redirectTo };
}

export async function signOut() {
  const supabase = (await createClient()) as any;
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function forgotPassword(formData: FormData) {
  const email = formData.get("email") as string;

  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid email address" };
  }

  const supabase = (await createClient()) as any;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { error: null, message: "Password reset link sent to your email" };
}

export async function selectRole(role: "client" | "freelancer") {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to select a role.", redirectTo: "/login" };
  }

  // Ensure user record exists using adminClient
  await adminClient.from("users").upsert(
    {
      id: user.id,
      email: user.email,
    },
    { onConflict: "id" }
  );

  const { error } = await adminClient
    .from("users")
    .update({ role, onboarding_step: 1 })
    .eq("id", user.id);

  if (error) {
    return { error: error.message, redirectTo: null };
  }

  if (role === "client") {
    const { data: existingClient } = await adminClient
      .from("client_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingClient) {
      await adminClient.from("client_profiles").insert({
        user_id: user.id,
        full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Client",
      });
    }
  } else {
    const { data: existingFreelancer } = await adminClient
      .from("freelancer_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingFreelancer) {
      await adminClient.from("freelancer_profiles").insert({
        user_id: user.id,
        full_name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Freelancer",
      });
    }
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    redirectTo: role === "client" ? "/onboarding/client" : "/onboarding/freelancer",
  };
}
