import { z } from "zod";

// Auth schemas
export const signUpSchema = z
  .object({
    full_name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name too long"),
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirm_password: z.string(),
    terms_accepted: z.boolean().refine((v) => v === true, {
      message: "You must accept the terms of service",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase")
      .regex(/[0-9]/, "Must contain a number"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

// Project schemas
export const projectSchema = z.object({
  title: z
    .string()
    .min(10, "Title must be at least 10 characters")
    .max(200, "Title too long"),
  description: z
    .string()
    .min(100, "Description must be at least 100 characters")
    .max(10000, "Description too long"),
  category_id: z.string().uuid("Please select a category"),
  project_type: z.enum(["fixed", "hourly"]),
  budget_min: z.number().min(5, "Minimum budget is $5").optional(),
  budget_max: z
    .number()
    .min(5, "Maximum budget is $5")
    .max(1000000, "Budget too large")
    .optional(),
  currency: z.string().length(3, "Invalid currency"),
  experience_level: z.enum(["entry", "intermediate", "expert"]),
  deadline: z.string().optional(),
  visibility: z.enum(["public", "invite_only"]).default("public"),
  freelancers_required: z.number().min(1).max(50).default(1),
  skills: z.array(z.string().uuid()).min(1, "Select at least one skill"),
});

// Proposal schemas
export const proposalSchema = z.object({
  bid_amount: z
    .number()
    .min(5, "Bid must be at least $5")
    .max(1000000, "Bid too large"),
  currency: z.string().length(3),
  delivery_days: z
    .number()
    .min(1, "Delivery must be at least 1 day")
    .max(365, "Delivery too long"),
  cover_letter: z
    .string()
    .min(100, "Cover letter must be at least 100 characters")
    .max(5000, "Cover letter too long"),
  portfolio_items: z.array(z.string().uuid()).max(5).default([]),
});

// Profile schemas - Freelancer
export const freelancerStep1Schema = z.object({
  full_name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100),
});

export const freelancerStep2Schema = z.object({
  professional_headline: z
    .string()
    .min(10, "Headline must be at least 10 characters")
    .max(150, "Headline too long"),
});

export const freelancerStep3Schema = z.object({
  skills: z.array(z.string()).min(1, "Add at least one skill").max(20),
});

export const freelancerStep7Schema = z.object({
  hourly_rate: z.number().min(1, "Rate must be at least $1").optional(),
  preferred_currency: z.string().length(3).default("USD"),
});

export const freelancerStep8Schema = z.object({
  country: z.string().min(2, "Please select your country"),
  timezone: z.string().min(1, "Please select your timezone"),
  languages: z.array(z.string()).min(1, "Add at least one language"),
});

// Profile schemas - Client
export const clientStep1Schema = z.object({
  full_name: z.string().min(2).max(100),
});

export const clientStep2Schema = z.object({
  company_name: z.string().min(2, "Company name required").max(200),
});

export const clientStep3Schema = z.object({
  company_website: z
    .string()
    .url("Invalid URL")
    .optional()
    .or(z.literal("")),
});

export const clientStep4Schema = z.object({
  industry: z.string().min(1, "Please select your industry"),
});

export const clientStep5Schema = z.object({
  company_size: z.string().min(1, "Please select company size"),
});

export const clientStep7Schema = z.object({
  country: z.string().min(2, "Please select your country"),
  timezone: z.string().min(1, "Please select your timezone"),
});

// Milestone schema
export const milestoneSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().max(2000).optional(),
  amount: z.number().min(1, "Amount must be at least $1"),
  currency: z.string().length(3),
  due_date: z.string().optional(),
  deliverables: z.string().max(2000).optional(),
});

// Message schema
export const messageSchema = z.object({
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(10000, "Message too long"),
});

// Review schema
export const reviewSchema = z.object({
  rating: z
    .number()
    .min(1, "Rating required")
    .max(5, "Rating max is 5"),
  title: z.string().max(200).optional(),
  comment: z.string().max(2000).optional(),
});

export type SignUpFormData = z.infer<typeof signUpSchema>;
export type SignInFormData = z.infer<typeof signInSchema>;
export type ProjectFormData = z.infer<typeof projectSchema>;
export type ProposalFormData = z.infer<typeof proposalSchema>;

