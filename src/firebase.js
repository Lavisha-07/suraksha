import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://jevxmhcpootlukovorwj.supabase.co";
const SUPABASE_KEY = "sb_publishable_1XkFPcsJjKvqW-aOumxjKA_UplrBIZI";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── Contacts CRUD ─────────────────────────────────────────────────

export async function getContacts() {
  const { data, error } = await supabase
    .from("contacts")
    .select("*")
    .order("id", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function addContact(contact) {
  const { data, error } = await supabase
    .from("contacts")
    .insert([{ name: contact.name, phone: contact.phone, relation: contact.relation }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function removeContact(id) {
  const { error } = await supabase
    .from("contacts")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
