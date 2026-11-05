import { supabase } from "@/integrations/supabase/client";

export async function recordRegistrationPolicyAcceptance() {
  const { data, error } = await supabase.auth.getUser();
  if (error || data.user?.user_metadata?.["policy_acceptance"] !== true) return;

  const { error: recordError } = await supabase.rpc("record_registration_policy_acceptance");
  if (recordError) {
    console.error("[policies] Could not record registration acceptance", recordError);
  }
}
