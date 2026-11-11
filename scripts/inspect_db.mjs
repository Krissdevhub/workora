import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Read .env.local
const envContent = fs.readFileSync(".env.local", "utf8");
const env = {};
for (const line of envContent.split("\n")) {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let key = match[1];
    let val = match[2] || "";
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    env[key] = val.trim();
  }
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function main() {
  const { data, error } = await supabase.from("projects").select("*").limit(1);
  if (error) {
    console.error("Error fetching projects:", error);
  } else {
    console.log("Project columns:", Object.keys(data[0] || {}));
  }

  // Check tables: freelancer_bid_balances, bid_usage_history, contact_masking_logs, message_abuse_reports
  for (const tbl of ["freelancer_bid_balances", "bid_usage_history", "contact_masking_logs", "message_abuse_reports"]) {
    const { error: tErr } = await supabase.from(tbl).select("*").limit(1);
    console.log(`Table '${tbl}' status:`, tErr ? `Missing/Error: ${tErr.message}` : "EXISTS");
  }
}

main();

