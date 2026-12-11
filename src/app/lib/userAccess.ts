import { supabase } from "./supabaseClient";

export interface UserAccess {
  pdf_access: boolean;
  cbt_access: boolean;
  cbt_expires_at: string | null;
  jamb_access?: boolean;
  jamb_expires_at?: string | null;
  jamb_coupon_months?: number;
  cbt_coupon_months?: number;
}

const defaultAccess: UserAccess = {
  pdf_access: false,
  cbt_access: false,
  cbt_expires_at: null,
  jamb_access: false,
  jamb_expires_at: null,
  jamb_coupon_months: 0,
  cbt_coupon_months: 0,
};

// Fetch access flags from Supabase for the logged-in user (and activate any due referral coupons)
export async function fetchUserAccess(userId: string): Promise<UserAccess> {
  const { data: rpcData, error: rpcError } = await supabase.rpc("get_my_user_access");
  if (!rpcError && rpcData) {
    return {
      pdf_access: Boolean(rpcData.pdf_access),
      cbt_access: Boolean(rpcData.cbt_access),
      cbt_expires_at: rpcData.cbt_expires_at ?? null,
      jamb_access: Boolean(rpcData.jamb_access),
      jamb_expires_at: rpcData.jamb_expires_at ?? null,
      jamb_coupon_months: Number(rpcData.jamb_coupon_months ?? 0),
      cbt_coupon_months: Number(rpcData.cbt_coupon_months ?? 0),
    };
  }

  const { data, error } = await supabase
    .from("user_access")
    .select("pdf_access, cbt_access, cbt_expires_at, jamb_access, jamb_expires_at, jamb_coupon_months, cbt_coupon_months")
    .eq("user_id", userId)
    .single();

  if (error || !data) return defaultAccess;

  const cbtExpired = Boolean(data.cbt_access && data.cbt_expires_at && Date.now() > new Date(data.cbt_expires_at).getTime());
  const jambExpired = Boolean(data.jamb_access && data.jamb_expires_at && Date.now() > new Date(data.jamb_expires_at).getTime());

  return {
    ...data,
    cbt_access: cbtExpired ? false : Boolean(data.cbt_access),
    jamb_access: jambExpired ? false : Boolean(data.jamb_access),
  } as UserAccess;
}

export function isCbtAccessExpired(cbtExpiresAt: string | null): boolean {
  if (!cbtExpiresAt) return false;
  return Date.now() > new Date(cbtExpiresAt).getTime();
}
