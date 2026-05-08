import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://getlmincoigtzyuzgmmo.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdldGxtaW5jb2lndHp5dXpnbW1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwMzM0MjYsImV4cCI6MjA5MzYwOTQyNn0.PkiGtpft-dkwkfNwMcIYEKRAgcF593pCLpO3QQVu14Q";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function resetDb() {
  await supabase.from("matches").delete().not("id", "is", null);
  await supabase.from("seniors").delete().not("id", "is", null);
  await supabase.from("jobs").delete().not("id", "is", null);
}
