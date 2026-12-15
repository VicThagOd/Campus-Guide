// supabase/functions/create-flutterwave-payment/index.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

const PRODUCT_AMOUNTS = {
  pdf: 2010.75,
  cbt: 2010.75,
} as const;

interface TicketItem {
  tierName: string;
  tierPrice: number;
  quantity: number;
  tierId?: string;
}

interface CreatePaymentPayload {
  amount: number;
  paymentType: "pdf" | "cbt" | "jamb" | "ticket" | "inspection" | "tier" | "pageant";
  userId?: string;
  email: string;
  name: string;
  course?: string;
  months?: number;
  eventId?: string;
  tierId?: string;
  tierName?: string;
  ticketPrice?: number;
  items?: TicketItem[];
  accommodationId?: string;
  whatsappNumber?: string;
  contestantId?: string;
  contestantData?: any;
}

// Build a unique, unpredictable tx_ref for Flutterwave
function buildTxRef(paymentType: string): string {
  return `cg_${paymentType}_${crypto.randomUUID()}`;
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const secretKey = Deno.env.get("FLW_SECRET_KEY");
    const publicBaseUrl = Deno.env.get("PUBLIC_SITE_URL") || "https://campusguide.ng";

    if (!secretKey) {
      return new Response("Flutterwave payment environment is not configured.", {
        status: 500,
        headers: corsHeaders,
      });
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    let authedUserId: string | null = null;
    if (token) {
      const { data: authData, error: authErr } = await supabase.auth.getUser(token);
      if (!authErr && authData?.user?.id) {
        authedUserId = authData.user.id;
      }
    }

    const payload = (await req.json()) as CreatePaymentPayload;
    const {
      amount,
      paymentType,
      email,
      name,
      eventId,
      tierId,
      tierName,
      ticketPrice,
      items,
      accommodationId,
      whatsappNumber,
      contestantId,
      contestantData,
    } = payload;

    if ((paymentType === "jamb" || paymentType === "cbt" || paymentType === "pdf") && !authedUserId) {
      return new Response("Authentication required to purchase this subscription.", { status: 401, headers: corsHeaders });
    }

    const userId = authedUserId || "00000000-0000-0000-0000-000000000000";
    const course = payload.course || "General";

    if (!email || !name) {
      return new Response("Missing required payment fields (email, name).", { status: 400, headers: corsHeaders });
    }

    const validMonths = Math.max(1, Math.min(4, Math.floor(Number(payload.months) || 1)));

    let sanitizedItems = items;

    // Verify amount based on product type
    let basePrice = 0;
    if (paymentType === "jamb") {
      basePrice = validMonths * 1000;
    } else if (paymentType === "cbt" || paymentType === "pdf") {
      basePrice = 2000;
    } else if (paymentType === "inspection") {
      basePrice = 5000;
      if (!accommodationId || !whatsappNumber) {
        return new Response("Missing accommodation inspection details.", { status: 400, headers: corsHeaders });
      }
    } else if (paymentType === "pageant") {
      basePrice = 1000;
    } else if (paymentType === "ticket") {
      if (!eventId) {
        return new Response("Missing event ticket details.", { status: 400, headers: corsHeaders });
      }
      
      if (items && Array.isArray(items) && items.length > 0) {
        const { data: eventTiers, error: tiersErr } = await supabase
          .from("event_tiers")
          .select("id, tier_name, tier_price")
          .eq("event_id", eventId);

        if (tiersErr || !eventTiers || eventTiers.length === 0) {
          return new Response("Event tier details not found.", { status: 400, headers: corsHeaders });
        }

        const rebuiltItems: TicketItem[] = [];
        for (const it of items) {
          const qty = Math.floor(Number(it.quantity));
          if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
            return new Response("Invalid ticket quantity.", { status: 400, headers: corsHeaders });
          }
          const matchedTier = eventTiers.find(
            (t: any) => (it.tierId && t.id === it.tierId) || t.tier_name === it.tierName
          );
          if (!matchedTier) {
            return new Response("Invalid event ticket tier selected.", { status: 400, headers: corsHeaders });
          }
          const dbPrice = Number(matchedTier.tier_price) || 0;
          basePrice += dbPrice * qty;
          rebuiltItems.push({
            tierId: matchedTier.id,
            tierName: matchedTier.tier_name,
            tierPrice: dbPrice,
            quantity: qty,
          });
        }
        sanitizedItems = rebuiltItems;
      } else if (tierName) {
        // Fetch tier price from the database
        const { data: tier, error: tierError } = await supabase
          .from("event_tiers")
          .select("tier_price")
          .eq("event_id", eventId)
          .eq("tier_name", tierName)
          .single();

        if (tierError || !tier) {
          return new Response("Event tier details not found.", { status: 400, headers: corsHeaders });
        }
        basePrice = Number(tier.tier_price) || 0;
      } else {
        // Fetch standard ticket price from the events table
        const { data: event, error: eventError } = await supabase
          .from("events")
          .select("ticket_price")
          .eq("id", eventId)
          .single();

        if (eventError || !event) {
          return new Response("Event details not found.", { status: 400, headers: corsHeaders });
        }
        basePrice = Number(event.ticket_price) || 0;
      }
    } else if (paymentType === "tier") {
      if (!eventId || !tierName || !whatsappNumber) {
        return new Response("Missing event tier ticket details.", { status: 400, headers: corsHeaders });
      }
      // Fetch tier price from the database
      const { data: tier, error: tierError } = await supabase
        .from("event_tiers")
        .select("tier_price")
        .eq("event_id", eventId)
        .eq("tier_name", tierName)
        .single();

      if (tierError || !tier) {
        return new Response("Event tier details not found.", { status: 400, headers: corsHeaders });
      }
      basePrice = Number(tier.tier_price) || 0;
    } else {
      return new Response("Invalid payment type.", { status: 400, headers: corsHeaders });
    }

    // Calculate Flutterwave processing fee (1.4% for local transactions)
    const flwFee = basePrice * 0.014;
    const expectedAmount = paymentType === "pageant" ? 1000 : (basePrice + flwFee);
    const chargeAmount =
      paymentType === "jamb"
        ? basePrice + Math.round(basePrice * 0.04) + 3
        : amount;

    // Verify amount is within a reasonable difference (allowing minor rounding differences, card fees, or flat price)
    if (paymentType === "jamb") {
      if (amount < basePrice - 50 || amount > expectedAmount + 100) {
        return new Response(`Subscription amount mismatch. Expected ₦${basePrice.toLocaleString()}.`, {
          status: 400,
          headers: corsHeaders,
        });
      }
    } else if (paymentType === "pageant") {
      if (Math.abs(amount - 1000) > 50.0 && Math.abs(amount - 1014) > 50.0) {
        return new Response(`Pageant payment amount mismatch. Expected ₦1,000.`, {
          status: 400,
          headers: corsHeaders,
        });
      }
    } else if (paymentType === "cbt" || paymentType === "pdf") {
      if (amount < 1950 || amount > 2100) {
        return new Response(`Payment amount does not match the product cost (expected: ₦${expectedAmount.toFixed(2)}).`, {
          status: 400,
          headers: corsHeaders,
        });
      }
    } else if (paymentType === "inspection") {
      if (amount < 4900 || amount > 5200) {
        return new Response(`Payment amount mismatch for accommodation inspection. Expected ₦5,000.`, {
          status: 400,
          headers: corsHeaders,
        });
      }
    } else {
      if (Math.abs(amount - expectedAmount) > 100.0 && Math.abs(amount - basePrice) > 100.0) {
        return new Response(`Payment amount does not match the product cost (expected: ₦${expectedAmount.toFixed(2)}).`, {
          status: 400,
          headers: corsHeaders,
        });
      }
    }

    let activeContestantId = contestantId;

    // For pageant registrations, securely pre-register the contestant via service_role
    if (paymentType === "pageant" && contestantData && !activeContestantId) {
      try {
        const contestantUserId = (!userId || userId === "00000000-0000-0000-0000-000000000000") ? null : userId;
        const gender = contestantData.gender === "male" ? "male" : "female";
        const category = contestantData.category || (gender === "male" ? "mr_campus_guide" : "miss_campus_guide");

        const { data: newContestant, error: contestantErr } = await supabase
          .from("pageant_contestants")
          .insert({
            user_id: contestantUserId,
            name: contestantData.name,
            email: email.trim(),
            phone_number: contestantData.phone_number,
            matric_number: contestantData.matric_number || null,
            gender: gender,
            category: category,
            department: contestantData.department || "General",
            level: contestantData.level || "100L",
            state_of_origin: contestantData.state_of_origin || null,
            bio: contestantData.bio || null,
            why_face_of_cg: contestantData.why_face_of_cg || null,
            social_handles: contestantData.social_handles || {},
            cover_photo_url: contestantData.cover_photo_url,
            seated_photo_url: contestantData.seated_photo_url,
            standing_photo_url: contestantData.standing_photo_url,
            payment_status: "pending",
            is_approved: false,
          })
          .select("id, contestant_code, category_number")
          .single();

        if (contestantErr) {
          console.error("Failed to pre-register contestant via service_role:", contestantErr);
        } else if (newContestant) {
          activeContestantId = newContestant.id;
          console.log("Contestant pre-registered successfully via service_role:", newContestant.id, newContestant.contestant_code);
        }
      } catch (err) {
        console.error("Exception pre-registering contestant:", err);
      }
    }

    const txRef = buildTxRef(paymentType);
    let redirectUrl = `${publicBaseUrl.replace(/\/$/, "")}/payment/confirm?product=${paymentType}`;
    if (paymentType === "pageant" && activeContestantId) {
      redirectUrl += `&contestant_id=${encodeURIComponent(activeContestantId)}`;
    }

    // Save pending payment record (with metadata JSONB for ticket/inspection/pageant parameter pass)
    const { error: pendingError } = await supabase.from("pending_payments").insert({
      reference: txRef,
      user_id: userId,
      email,
      payment_type: paymentType,
      metadata: {
        eventId,
        tierId,
        tierName,
        ticketPrice: basePrice,
        items: sanitizedItems,
        accommodationId,
        whatsappNumber,
        contestantId: activeContestantId,
        contestantData,
        basePrice,
        expectedAmount: Math.round(basePrice * 100) / 100,
        currency: "NGN",
        months: paymentType === "jamb" ? validMonths : undefined,
      },
    });

    if (pendingError) {
      console.error("Failed to save pending payment", pendingError);
      return new Response("Could not initialize payment.", { status: 500, headers: corsHeaders });
    }

    // ----- FLUTTERWAVE STANDARD INITIALIZATION -----
    const flwResponse = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: txRef,
        amount: chargeAmount,
        currency: "NGN",
        redirect_url: redirectUrl,
        customer: {
          email,
          name,
        },
        customizations: {
          title:
            paymentType === "jamb"
              ? "UTME Subscription"
              : paymentType === "pdf"
              ? "Past Questions PDF"
              : paymentType === "cbt"
              ? "CBT Access"
              : paymentType === "inspection"
              ? "Hostel Inspection"
              : paymentType === "pageant"
              ? "Pageant Registration"
              : "Event Ticket Purchase",
          description:
            paymentType === "jamb"
              ? `${validMonths}-month UTME CBT & Tammy AI subscription`
              : paymentType === "pdf"
              ? "Past Questions PDF access"
              : paymentType === "cbt"
              ? "30-day live CBT access"
              : paymentType === "inspection"
              ? "Hostel Inspection fee payment"
              : paymentType === "pageant"
              ? "Mr & Mrs Campus Guide Contestant Fee"
              : "Event gate pass ticket",
        },
        meta: {
          userId,
          course,
          paymentType,
          eventId,
          tierName,
          ticketPrice,
          accommodationId,
          contestantId,
        },
      }),
    });

    const flwJson = await flwResponse.json();
    const checkoutUrl = flwJson?.data?.link;

    if (!flwResponse.ok || !checkoutUrl) {
      console.error("Flutterwave initialize error", flwJson);
      // Clean up pending payment
      await supabase.from("pending_payments").delete().eq("reference", txRef);
      const errMsg = flwJson?.message || "Could not initialize Flutterwave payment.";
      return new Response(errMsg, { status: 502, headers: corsHeaders });
    }

    return Response.json({ checkoutUrl, reference: txRef }, { headers: corsHeaders });
  } catch (error: any) {
    console.error("Payment initialization exception:", error);
    return new Response(error?.message || "Payment initialization failed.", { status: 500, headers: corsHeaders });
  }
});
