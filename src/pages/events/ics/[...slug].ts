import type { APIRoute } from 'astro';
import { getCollection, getEntry } from 'astro:content';

export const prerender = false;

const pad = (n: number) => String(n).padStart(2, '0');
const toIcsDate = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;

export const GET: APIRoute = async ({ params }) => {
  const slug = (params.slug as string).replace(/\.ics$/, '');
  const events = await getCollection('events');
  const event = events.find((e) => e.id === `${slug}.md` || e.id === slug);
  if (!event) return new Response('Not found', { status: 404 });

  const artist = await getEntry(event.data.artist);
  const start = event.data.date;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Prime6 Records//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@prime6records.com`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${artist?.data.name ?? ''} at ${event.data.venue}`,
    `LOCATION:${event.data.venue}, ${event.data.city}, ${event.data.country}`,
    `DESCRIPTION:Prime6 Records live: ${artist?.data.name} — ${event.data.venue}. Tickets: ${event.data.ticketUrl ?? 'TBA'}`,
    event.data.ticketUrl ? `URL:${event.data.ticketUrl}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');

  return new Response(ics, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="prime6-${slug}.ics"`,
    },
  });
};
