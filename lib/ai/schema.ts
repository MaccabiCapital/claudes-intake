import { z } from "zod";

export const generatedContentSchema = z.object({
  problem_statement: z.string().min(1),
  solution_summary: z.string().min(1),
  package_bullets: z.array(z.string()).length(5),
  scope_in_polished: z.array(z.string()).length(3),
  scope_out_polished: z.array(z.string()).length(2),
  timeline_narrative: z.string().min(1),
  next_steps: z.string().min(1),
});

export type GeneratedContent = z.infer<typeof generatedContentSchema>;
