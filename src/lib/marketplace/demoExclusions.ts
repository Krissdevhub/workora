/**
 * Explicit UUID exclusion list for suspected seeded, demo, and internal QA records.
 * Database rows are preserved untouched; public-facing queries filter out these IDs server-side.
 * Matches exclusively by explicit UUIDs (never by email domain).
 */

export const EXCLUDED_DEMO_FREELANCER_PROFILE_IDS: readonly string[] = [
  "ebf37446-3ad0-4cbd-b634-69c61ac2b436", // Marcus Vance
  "71fe2d28-970f-4715-b3df-694e416a9524", // Aiko Tanaka
  "ae7124e7-41e1-4f42-a848-341de7bae2ce", // Devon Reed
  "cd71c9e7-ce85-477e-9736-7c8e7e435769", // Elena Rostova
  "e59fc731-9531-4b7d-954c-01c6364cf1c0", // Kenji Sato
  "5fca50db-b191-4d98-8c08-f98350e6238e", // Sarah Lin
  "d15caa7c-1e97-43cf-b2cc-b3960d13dc1f", // Test Freelancer
  "c9682dbb-ba37-4a96-ba2d-a894949ddc31", // Shreya (auto-created freelancer profile row during E2E isolation test)
];

export const EXCLUDED_DEMO_FREELANCER_USER_IDS: readonly string[] = [
  "499f92f5-44e6-443f-8d40-aca35c13fbe9", // Marcus Vance
  "6ef33285-211a-48b0-8a25-dca6aadb7d9b", // Aiko Tanaka
  "d65c5c7c-77bf-41f3-ae9e-f9151595e353", // Devon Reed
  "4c4b8571-b8a4-45c7-965f-09eab4eb6a0c", // Elena Rostova
  "12fcf4e3-4431-4445-a90c-ad16ef861fac", // Kenji Sato
  "406488b1-64d2-42ce-aac0-478cb5caf123", // Sarah Lin
  "b76fadc2-a6b5-4ceb-849b-46484bf69d42", // Test Freelancer
];

export const EXCLUDED_DEMO_CLIENT_PROFILE_IDS: readonly string[] = [
  "c119a448-df41-48df-b9a6-90d66f44d70b", // Client Alpha / Alpha Dynamics Corp
  "9b0a0ff5-6ae9-4ca0-b34e-b32ee9f6c656", // Client Beta / Beta Ventures Ltd
  "99b2f459-7151-4a30-a64d-7bbf8c2a1c8f", // Shreya / ASD
  "f883d179-b385-4545-a427-beaf9affeadd", // Rishi Pandey (QA test client)
  "e7cf1c39-4e95-47da-9985-8b8b99d174be", // Test / Test Client Organization
  "36f48c4f-810e-4cf4-bd99-3fff2050a802", // Internal QA client clone
  "52998a6f-1332-4329-bd62-414374782939", // Internal QA client clone
  "db37d7c5-5355-477b-867b-bba7d3109ede", // Internal QA client clone
  "73b4de58-8511-416b-9ed8-71898be135d1", // Internal QA client clone
  "f02f141b-b158-44b6-bc23-eb8b9cfe8dd2", // Internal QA client clone
  "f948bd9c-8482-45f1-a845-9faf6b1e210c", // Internal QA client clone
];

export const EXCLUDED_DEMO_CLIENT_USER_IDS: readonly string[] = [
  "4b64eda2-cf21-46dd-8a08-101d1f3012c9", // Client Alpha
  "6cd3d8ae-208b-482e-a641-a84b95d4c81d", // Client Beta
  "51b33081-6d0e-4b6d-b84d-df59e667454a", // Shreya / ASD
  "4801ca74-39c9-40b3-b953-c690af82579b", // Rishi Pandey
  "95a183f4-4058-446e-87ed-4f79a517e4e7", // Test / Test Client Org
  "de1daf84-727b-48a9-95cd-c69cfdde126d", // Internal QA clone
  "619bf6e3-95e0-4caf-b502-67f549c7a7b7", // Internal QA clone (incomplete onboarding)
  "43130f0a-42ba-46db-97d3-2cdceebce73a", // Internal QA clone
  "8c092350-b33e-47a8-9b5e-160c3c0f645e", // Internal QA clone
  "9bdf6766-a254-4b4d-a709-9de0266f5bee", // Internal QA clone
  "6dde15df-33c5-40b6-b8aa-e615b800eee2", // Internal QA clone
  "b33e7739-55fe-4330-b3a2-67c765946817", // Internal QA clone
  "d4c59052-7556-4b26-927a-f8159f248427", // Internal QA clone
];

export const EXCLUDED_DEMO_PROJECT_IDS: readonly string[] = [
  // Client Beta (1 public)
  "ed094f28-40a7-4f4b-94fc-e4cfc88839a0",
  // Client Alpha (7 public)
  "fa1dd3a0-37f6-4829-b6cc-730c6b1b2b8b",
  "17b25249-c5c6-4bb6-b860-a2b43d5e6478",
  "7a4ac986-df79-48e2-a871-66785e0306f1",
  "c74298ca-738b-4f4d-85bb-602eb7a917d4",
  "bff72442-b14b-4a35-9fe7-49c8973dc701",
  "e802e906-79e4-4b35-b60b-1823919f8d0c",
  "c56e7856-1fad-4886-a94b-0cfbc2d4e8f4",
  // Client Alpha (12 early_access_sample)
  "66eab3c6-7856-4f78-9595-69661da72f57",
  "f9f590c1-668d-4672-b112-8ea5f111d121",
  "a53dc311-46e8-490e-81ef-1907fcc92287",
  "0eef70ec-e48f-4c8a-8dea-77c9e11ace2e",
  "2a577132-ec6b-4e4e-ac25-966cec038ce4",
  "eb7ef05b-3cda-404b-b566-781c6d1083eb",
  "6cbb3749-9253-42bd-947b-fadebb36dfc1",
  "11cd6a33-9dcf-41f2-87e1-e63e0ab871c2",
  "e84ff84b-096c-4da0-a5ab-4ea2046f4f41",
  "b3f40f01-74dd-45d4-b3a4-3bb9db44b3c6",
  "464a35cb-e068-446e-8b3c-7f556f0f8339",
  "3da40793-15ad-46f2-83fa-ccad37e78a6f",
  // Internal QA client / admin test posts (4 public)
  "f99314ca-f9c2-468e-bba3-83ab0275b805",
  "93c308a0-1d4c-4d45-a5ce-c9d2f48c8950",
  "1654b8db-caf0-4416-a2bb-3eb275fede04",
  "a5ce7145-27a5-4a47-a819-c3dbe4aa68e4",
];

export const EXCLUDED_DEMO_REVIEW_IDS: readonly string[] = [
  "8bbf747f-f792-42c5-a9ae-5f9f1ef142bb",
];

const FREELANCER_PROFILE_SET = new Set(EXCLUDED_DEMO_FREELANCER_PROFILE_IDS);
const FREELANCER_USER_SET = new Set(EXCLUDED_DEMO_FREELANCER_USER_IDS);
const CLIENT_PROFILE_SET = new Set(EXCLUDED_DEMO_CLIENT_PROFILE_IDS);
const CLIENT_USER_SET = new Set(EXCLUDED_DEMO_CLIENT_USER_IDS);
const PROJECT_SET = new Set(EXCLUDED_DEMO_PROJECT_IDS);
const REVIEW_SET = new Set(EXCLUDED_DEMO_REVIEW_IDS);

export function isExcludedDemoFreelancer(opts: {
  profileId?: string | null;
  userId?: string | null;
}): boolean {
  if (opts.profileId && FREELANCER_PROFILE_SET.has(opts.profileId)) return true;
  if (opts.userId && FREELANCER_USER_SET.has(opts.userId)) return true;
  return false;
}

export function isExcludedDemoClient(opts: {
  profileId?: string | null;
  userId?: string | null;
}): boolean {
  if (opts.profileId && CLIENT_PROFILE_SET.has(opts.profileId)) return true;
  if (opts.userId && CLIENT_USER_SET.has(opts.userId)) return true;
  return false;
}

export function isExcludedDemoProject(opts: {
  projectId?: string | null;
  clientId?: string | null;
}): boolean {
  if (opts.projectId && PROJECT_SET.has(opts.projectId)) return true;
  if (opts.clientId && CLIENT_PROFILE_SET.has(opts.clientId)) return true;
  return false;
}

export function isExcludedDemoReview(opts: {
  reviewId?: string | null;
  reviewerId?: string | null;
  revieweeId?: string | null;
}): boolean {
  if (opts.reviewId && REVIEW_SET.has(opts.reviewId)) return true;
  if (opts.reviewerId && (CLIENT_USER_SET.has(opts.reviewerId) || FREELANCER_USER_SET.has(opts.reviewerId))) {
    return true;
  }
  if (opts.revieweeId && FREELANCER_USER_SET.has(opts.revieweeId)) {
    return true;
  }
  return false;
}
