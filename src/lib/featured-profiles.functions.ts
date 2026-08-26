import { createServerFn } from "@tanstack/react-start";

export const getFeaturedBoard = createServerFn({ method: "POST" })
  .inputValidator((data?: { viewer?: string }) => data)
  .handler(async ({ data }) => {
    const { processAndGetFeaturedBoard } = await import("./featured-profiles.server");
    return processAndGetFeaturedBoard(data?.viewer);
  });

export const purchaseFeaturedSlot = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      address: string;
      tagline: string;
      location?: string;
      displayName?: string;
      avatarUrl?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { enterFeaturedQueue } = await import("./featured-profiles.server");
    return enterFeaturedQueue(data);
  });
