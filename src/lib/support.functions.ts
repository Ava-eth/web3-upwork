import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const saveSupportSubmission = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        id: z.string().uuid().optional(),
        email: z.string().trim().max(320).optional().nullable(),
        message: z.string().trim().max(4000).optional().nullable(),
        walletAttempted: z.string().trim().max(200).optional().nullable(),
        userAgent: z.string().trim().max(1000).optional().nullable(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const email = data.email?.trim() || null;
    const message = data.message?.trim() || null;

    if (!email && !message) {
      throw new Error("Please enter your email or message.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = data.id ?? crypto.randomUUID();
    const { error } = await supabaseAdmin.from("support_submissions").upsert(
      {
        id,
        email,
        message,
        wallet_attempted: data.walletAttempted?.trim() || null,
        user_agent: data.userAgent?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) throw new Error(error.message);
    return { id };
  });