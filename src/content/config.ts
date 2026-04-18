import { defineCollection, reference, z } from 'astro:content';

const genreEnum = z.enum([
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

const artists = defineCollection({
  type: 'content',
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      slug: z.string().optional(),
      genre: z.array(genreEnum).default(['Other']),
      hometown: z.string().optional(),
      signedDate: z.coerce.date(),
      featured: z.boolean().default(false),
      portrait: z.string().optional(),
      heroImage: z.string().optional(),
      spotifyArtistId: z.string().optional(),
      appleMusicUrl: z.string().url().optional(),
      soundcloudUrl: z.string().url().optional(),
      youtubeChannel: z.string().url().optional(),
      instagram: z.string().optional(),
      tiktok: z.string().optional(),
      twitter: z.string().optional(),
      pressQuotes: z
        .array(z.object({ quote: z.string(), source: z.string() }))
        .default([]),
      musicVideos: z
        .array(z.object({ title: z.string(), youtubeId: z.string() }))
        .default([]),
      placeholder: z.boolean().default(false),
    }),
});

const releases = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    artist: reference('artists'),
    releaseDate: z.coerce.date(),
    type: z.enum(['Album', 'EP', 'Single', 'Mixtape']),
    coverArt: z.string().optional(),
    catalogNumber: z.string().optional(),
    presaveEnabled: z.boolean().default(false),
    tracklist: z
      .array(
        z.object({
          number: z.number(),
          title: z.string(),
          duration: z.string().optional(),
          features: z.string().optional(),
          previewUrl: z.string().url().optional(),
          lyrics: z.string().optional(),
        }),
      )
      .default([]),
    streamingLinks: z
      .object({
        spotify: z.string().url().optional(),
        appleMusic: z.string().url().optional(),
        tidal: z.string().url().optional(),
        amazon: z.string().url().optional(),
        youtubeMusic: z.string().url().optional(),
        soundcloud: z.string().url().optional(),
        bandcamp: z.string().url().optional(),
        deezer: z.string().url().optional(),
      })
      .default({}),
    credits: z
      .array(z.object({ role: z.string(), name: z.string() }))
      .default([]),
    syncMetadata: z
      .object({
        availableForSync: z.boolean().default(false),
        mood: z
          .array(
            z.enum([
              'Dark',
              'Uplifting',
              'Tense',
              'Romantic',
              'Hype',
              'Melancholic',
              'Energetic',
              'Chill',
            ]),
          )
          .default([]),
        bpm: z.number().optional(),
        hasVocals: z.boolean().default(true),
      })
      .default({ availableForSync: false, mood: [], hasVocals: true }),
    placeholder: z.boolean().default(false),
  }),
});

const events = defineCollection({
  type: 'content',
  schema: z.object({
    date: z.coerce.date(),
    artist: reference('artists'),
    venue: z.string(),
    city: z.string(),
    country: z.string(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    ticketUrl: z.string().url().optional(),
    soldOut: z.boolean().default(false),
  }),
});

const journal = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    publishedAt: z.coerce.date(),
    category: z.enum([
      'News',
      'Interviews',
      'Behind the Scenes',
      'Toronto Scene',
      'Release Announcements',
      'Signings',
    ]),
    heroImage: z.string().optional(),
    excerpt: z.string(),
    author: z.string().default('Prime6 Editorial'),
    relatedArtists: z.array(reference('artists')).default([]),
  }),
});

const pages = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string().optional(),
    manifesto: z.string().optional(),
    peterBio: z.string().optional(),
    milestones: z
      .array(z.object({ year: z.string(), title: z.string(), description: z.string() }))
      .optional(),
    intro: z.string().optional(),
    pitch: z.string().optional(),
    heroHeadline: z.string().optional(),
    heroSubtext: z.string().optional(),
    manifestoShort: z.string().optional(),
    latestReleaseSlug: z.string().optional(),
    contactEmail: z.string().optional(),
    pressEmail: z.string().optional(),
    submissionsEmail: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    instagram: z.string().optional(),
    tiktok: z.string().optional(),
    youtube: z.string().optional(),
    spotifyLabelUrl: z.string().optional(),
    appleMusicLabelUrl: z.string().optional(),
  }),
});

export const collections = { artists, releases, events, journal, pages };
