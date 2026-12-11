import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface ReferralCardProps {
  userId?: string;
  username?: string;
  scope: "jamb" | "post_utme";
}

export function ReferralCard({ userId, username, scope }: ReferralCardProps) {
  const [unrewardedCount, setUnrewardedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!userId || !supabase) return;
    let cancelled = false;

    async function loadReferrals() {
      const { data, error } = await supabase
        .from("referrals")
        .select("id, rewarded")
        .eq("referrer_id", userId)
        .eq("scope", scope);

      if (cancelled || error || !data) return;
      setTotalCount(data.length);
      setUnrewardedCount(data.filter((r: any) => !r.rewarded).length);
    }

    loadReferrals();
    return () => {
      cancelled = true;
    };
  }, [userId, scope]);

  const refHandle = (username || "").trim();
  const refUrl = refHandle
    ? `${window.location.origin}/login?ref=${encodeURIComponent(refHandle)}`
    : "";

  const progress = Math.min(5, unrewardedCount % 5 === 0 && unrewardedCount > 0 ? 5 : unrewardedCount % 5);
  const monthsEarned = Math.floor(totalCount / 5);
  const rewardLabel = scope === "jamb" ? "1 month of JAMB UTME Pro" : "1 month of Post-UTME CBT";

  const handleCopy = async () => {
    if (!refUrl) return;
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-[#181A19]">Refer 5 Friends, Get 1 Month Free</h4>
          <p className="text-xs text-gray-600 mt-0.5">
            Each friend who signs up with your link and pays for {scope === "jamb" ? "JAMB" : "Post-UTME"} unlocks{" "}
            {rewardLabel}.
          </p>
        </div>
        <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#EEF2FC] text-[#2F4EA2] text-xs font-bold tabular-nums">
          {progress} / 5
        </span>
      </div>

      <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-[#2F4EA2] transition-all duration-300"
          style={{ width: `${(progress / 5) * 100}%` }}
        />
      </div>

      {refUrl ? (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <input
            type="text"
            readOnly
            value={refUrl}
            aria-label="Referral link"
            className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-gray-200 bg-[#FAF9F5] text-xs text-gray-700 truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-lg bg-[#2F4EA2] hover:bg-[#243E85] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      ) : (
        <p className="text-xs text-gray-500">Set a username in your profile to get your referral link.</p>
      )}

      {monthsEarned > 0 && (
        <p className="text-xs font-semibold text-emerald-700 tabular-nums">
          Earned {monthsEarned} free {monthsEarned === 1 ? "month" : "months"} so far ({totalCount} paid referrals).
        </p>
      )}
    </div>
  );
}
