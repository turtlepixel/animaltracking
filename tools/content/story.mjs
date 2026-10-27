// Compose a short, strictly factual story for an animal from its recorded
// fields. These are real animals: nothing here is invented, and any clause
// whose field is missing is left out. Distance is deliberately omitted — the
// app shows it in the user's chosen units right above the story.

function taggedDate(isoDay) {
  if (!isoDay) return null;
  const d = new Date(`${String(isoDay).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

const clean = (s) => (typeof s === 'string' && s.trim() ? s.trim() : null);

export function composeStory(a) {
  const species = clean(a.common_name);
  const place = clean(a.tagged_place);
  const date = taggedDate(a.tagged_on);
  const tracker = clean(a.tracker_type);

  const first =
    (species ? `${a.name} is a ${species} tagged by researchers` : `${a.name} was tagged by researchers`) +
    (place ? ` in ${place}` : '') +
    (date ? ` on ${date}` : '') +
    (tracker ? ` (${tracker})` : '') +
    '.';

  const days = Number(a.total_days);
  const second = Number.isFinite(days) && days > 0 ? ` Researchers followed ${a.name} for ${days.toLocaleString('en-US')} days.` : '';
  return first + second;
}
