// Species names come capitalised ("Gray wolf"); mid-sentence they read better
// in lower case, except words that are names of places or peoples.

const PROPER = /^(African|American|Asian|Atlantic|Eurasian|European|Galápagos|Mediterranean|Pacific|Arctic|Indian)\b/;

export function speciesInSentence(name: string): string {
  return PROPER.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);
}

/** "an osprey", "a European herring gull" ("Eu" sounds like "you"). */
export function aSpecies(name: string): string {
  const s = speciesInSentence(name);
  const vowelSound = /^[aeiou]/i.test(s) && !/^(eu|uni|use)/i.test(s);
  return `${vowelSound ? 'an' : 'a'} ${s}`;
}
