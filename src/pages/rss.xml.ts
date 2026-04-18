import rss from '@astrojs/rss';
import { getCollection, getEntry } from 'astro:content';
import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
  const posts = await getCollection('journal');
  const releases = await getCollection('releases');

  const items = [
    ...posts.map((p) => ({
      title: p.data.title,
      pubDate: p.data.publishedAt,
      description: p.data.excerpt,
      link: `/journal/${p.slug}`,
      categories: [p.data.category],
    })),
    ...(await Promise.all(releases.map(async (r) => {
      const a = await getEntry(r.data.artist);
      return {
        title: `${r.data.title} — ${a?.data.name ?? ''}`,
        pubDate: r.data.releaseDate,
        description: `New ${r.data.type.toLowerCase()} from ${a?.data.name} on Prime6 Records.`,
        link: `/releases/${r.slug}`,
        categories: ['Release'],
      };
    }))),
  ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  return rss({
    title: 'Prime6 Records',
    description: 'Toronto. Global. Prime. Releases and editorial from Prime6 Records.',
    site: ctx.site?.toString() ?? 'https://prime6records.com',
    items,
    customData: `<language>en-ca</language><copyright>© ${new Date().getFullYear()} Prime6 Records Inc.</copyright>`,
  });
};
