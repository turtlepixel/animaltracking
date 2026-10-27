// When an animal has no written story yet, say only what the tracking record
// holds — never invent details about a real animal.
interface StoryFields {
  name: string;
  tagged_place: string | null;
  tagged_on: string | null;
  tracker_type: string | null;
}

function taggedDate(isoDay: string | null): string | null {
  if (!isoDay) return null;
  const d = new Date(`${isoDay.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function storyFallback(a: StoryFields): string {
  const place = a.tagged_place?.trim();
  const date = taggedDate(a.tagged_on);
  const tracker = a.tracker_type?.trim();
  return (
    `${a.name} was tagged by researchers` +
    (place ? ` in ${place}` : '') +
    (date ? ` on ${date}` : '') +
    (tracker ? ` (${tracker})` : '') +
    '.'
  );
}
