// Small pure helpers for the Profile and Edit profile screens.
const MAX_NAME = 30;

export type NameCheck = { ok: true; name: string } | { ok: false; error: string };

export function validateDisplayName(raw: string): NameCheck {
  const name = raw.trim();
  if (!name) return { ok: false, error: 'Enter a name.' };
  if (name.length > MAX_NAME) return { ok: false, error: `Keep it to ${MAX_NAME} characters or fewer.` };
  return { ok: true, name };
}

export function joinedLabel(createdAt: string): string {
  return `Joined ${new Date(createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`;
}
