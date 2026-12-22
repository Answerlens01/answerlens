import { z } from "zod";

import { objectIdSchema } from "@answerlens/shared";

export const createPlaceholderJobBody = z.object({ message: z.string().min(1).max(200) });
export const placeholderJobParams = z.object({ id: objectIdSchema });

export type CreatePlaceholderJobBody = z.infer<typeof createPlaceholderJobBody>;
