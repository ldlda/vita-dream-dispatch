import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*/article.mdx', base: './src/projects' }),
  schema: z.object({
    order: z.number().optional(),
    day: z.number().optional(),
    badge: z.string(),
    kind: z.enum(['challenge', 'bonus']).default('challenge'),
    date: z.string(),
    dateLabel: z.string(),
    status: z.enum(['published', 'scheduled']),
    option: z.string().optional(),
    title: z.string().optional(),
    href: z.string().optional(),
    summary: z.string().optional(),
    artifacts: z.array(z.string()).optional(),
  }),
});

export const collections = { projects };
