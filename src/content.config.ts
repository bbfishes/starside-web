import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const tours = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tours' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      seoTitle: z.string().optional(), // 選用：供 <title> 使用的含關鍵字版本；不影響 H1
      order: z.number(), // 列表排序
      category: z.enum(['stargazing', 'nature', 'culture']),
      price: z.string().optional(), // 例 "NTD 750 / 人"
      duration: z.string().optional(), // 例 "19:00–21:00"
      cover: image(),
      summary: z.string(),
    }),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      author: z.string().optional(),
      date: z.coerce.date(),
      cover: image().optional(),
      summary: z.string().optional(),
    }),
});

export const collections = { tours, posts };
