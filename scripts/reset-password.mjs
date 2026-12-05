import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.log("usage: node --env-file=.env.test scripts/reset-password.mjs <email> <new-password (8+ chars)>");
  process.exit(1);
}

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const { data, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;
const user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
if (!user) {
  console.log(`No user ${email}. Existing users:`, data.users.map((u) => u.email).join(", ") || "(none)");
  process.exit(1);
}
const { error } = await db.auth.admin.updateUserById(user.id, { password });
console.log(error ? `Failed: ${error.message}` : `Password updated for ${user.email}`);
