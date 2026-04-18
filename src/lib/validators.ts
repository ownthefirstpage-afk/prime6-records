import { z } from 'zod';

const genre = z.enum([
  'Hip-Hop',
  'R&B',
  'Afrobeats',
  'Pop',
  'Electronic',
  'House',
  'Amapiano',
  'Alt',
  'Other',
]);

const pro = z.enum(['SOCAN', 'ASCAP', 'BMI', 'SESAC', 'PRS', 'Other', 'Not yet']);

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .refine((v) => !v || /^https?:\/\//i.test(v), { message: 'Must start with http(s)://' });

export const submitSchema = z.object({
  artistName: z.string().trim().min(1, 'Required').max(120),
  legalName: z.string().trim().min(1, 'Required').max(160),
  email: z.string().trim().email('Invalid email'),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  location: z.string().trim().min(2, 'City, Country required').max(120),
  genre,
  streamingLink: z.string().trim().url('Must be a valid URL'),
  instagram: optionalUrl.or(z.literal('')),
  tiktok: optionalUrl.or(z.literal('')),
  spotify: optionalUrl.or(z.literal('')),
  pro,
  monthlyListeners: z.coerce.number().int().nonnegative().max(100_000_000).optional().or(z.literal('')),
  bio: z.string().trim().min(1, 'Required').max(500, 'Max 500 characters'),
  whyPrime6: z.string().trim().min(1, 'Required').max(300, 'Max 300 characters'),
  ownsMasters: z.literal('on', { errorMap: () => ({ message: 'You must confirm rights ownership.' }) }),
  acceptsRules: z.literal('on', { errorMap: () => ({ message: 'You must accept the submission rules.' }) }),
  website: z.string().max(0, 'Spam detected').optional(), // honeypot
});

export type SubmitInput = z.infer<typeof submitSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email(),
  topic: z.enum(['General', 'Press', 'Partnerships', 'Sync', 'Other']),
  message: z.string().trim().min(1).max(2000),
  website: z.string().max(0).optional(),
});

export const syncSchema = z.object({
  companyName: z.string().trim().min(1).max(160),
  contactName: z.string().trim().min(1).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  projectType: z.enum(['Film', 'TV', 'Advertising', 'Games', 'Trailer', 'Other']),
  usage: z.string().trim().min(1).max(500),
  territory: z.string().trim().min(1).max(200),
  budget: z.string().trim().max(120).optional().or(z.literal('')),
  deadline: z.string().trim().max(120).optional().or(z.literal('')),
  message: z.string().trim().max(2000).optional().or(z.literal('')),
  website: z.string().max(0).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  website: z.string().max(0).optional(),
});
