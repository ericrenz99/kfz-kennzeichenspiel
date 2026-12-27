import { plateLocations } from './locations.js';

export { plateLocations } from './locations.js';

const locationByPrefix = new Map(plateLocations.map((location) => [location.prefix, location]));

export const achievements = [
  {
    id: 'first-sighting',
    title: 'Erste Entdeckung',
    description: 'Entdecke dein erstes Kürzel im Atlas.',
    metric: 'prefixes',
    target: 1,
    badge: '01'
  },
  {
    id: 'five-unique',
    title: 'Fünf auf der Liste',
    description: 'Sammle fünf unterschiedliche Kürzel.',
    metric: 'prefixes',
    target: 5,
    badge: '05'
  },
  {
    id: 'ten-prefixes',
    title: 'Zehn Unterwegs',
    description: 'Entdecke zehn unterschiedliche Kürzel.',
    metric: 'prefixes',
    target: 10,
    badge: '10'
  },
  {
    id: 'twenty-five-prefixes',
    title: 'Die Sammlung wächst',
    description: 'Entdecke 25 unterschiedliche Kürzel.',
    metric: 'prefixes',
    target: 25,
    badge: '25'
  },
  {
    id: 'fifty-prefixes',
    title: 'Halbhundert',
    description: 'Entdecke 50 unterschiedliche Kürzel.',
    metric: 'prefixes',
    target: 50,
    badge: '50'
  },
  {
    id: 'hundred-prefixes',
    title: 'Kürzelprofi',
    description: 'Entdecke 100 unterschiedliche Kürzel.',
    metric: 'prefixes',
    target: 100,
    badge: '100'
  },
  {
    id: 'five-states',
    title: 'Bundesland-Bummel',
    description: 'Entdecke Kürzel aus fünf verschiedenen Bundesländern.',
    metric: 'states',
    target: 5,
    badge: '5×'
  },
  {
    id: 'ten-states',
    title: 'Deutschland-Entdecker',
    description: 'Entdecke Kürzel aus zehn verschiedenen Bundesländern.',
    metric: 'states',
    target: 10,
    badge: '10×'
  },
  {
    id: 'five-sightings',
    title: 'Fünf Mal gesehen',
    description: 'Erfasse fünf Sichtungen.',
    metric: 'entries',
    target: 5,
    badge: '5'
  },
  {
    id: 'fifty-sightings',
    title: 'Fünfzig Unterwegs',
    description: 'Erfasse 50 Sichtungen.',
    metric: 'entries',
    target: 50,
    badge: '50+'
  }
];

export const milestones = [
  {
    min: 0,
    title: 'Neugieriger Beobachter',
    description: 'Du hast den ersten Schritt gemacht. Entdecke dein erstes Kürzel.'
  },
  {
    min: 5,
    title: 'Kennzeichen-Sammler',
    description: 'Dein Atlas wächst und die ersten Muster werden sichtbar.'
  },
  {
    min: 10,
    title: 'Ortskenner',
    description: 'Du erkennst immer mehr Kürzel und verbindest sie mit ihren Herkunftsorten.'
  },
  {
    min: 25,
    title: 'Kürzeljäger',
    description: 'Deine Sammlung ist bereits ein kleiner Schatz an unterwegs entdeckten Geschichten.'
  },
  {
    min: 50,
    title: 'Atlas-Entdecker',
    description: 'Fünfzig Kürzel entdeckt: Du behältst den Überblick über das ganze Land.'
  },
  {
    min: 100,
    title: 'Kennzeichenprofi',
    description: 'Hundert Kürzel: Du bist ein wahrer Kenner der Straßen und ihrer Kürzel.'
  },
  {
    min: 250,
    title: 'Deutschland-Entdecker',
    description: 'Dein Atlas deckt schon einen großen Teil Deutschlands ab.'
  },
  {
    min: 500,
    title: 'Kürzel-Meister',
    description: 'Fünfhundert Kürzel: Nur noch ein kleiner Rest wartet auf dich.'
  },
  {
    min: 750,
    title: 'Legende der Landstraße',
    description: 'Du bist ein echtes Original unter den Kürzel-Sammlern.'
  }
];

export function normalizePlate(value) {
  return String(value ?? '').toUpperCase().replace(/[\s-]/g, '');
}

export function normalizePrefix(value) {
  return String(value ?? '').toUpperCase().replace(/[\s-]/g, '');
}

export function isValidPlate(value) {
  return /^[A-ZÄÖÜ]{1,3}[A-ZÄÖÜ0-9]{1,4}$/.test(normalizePlate(value));
}

export function isValidPrefix(value) {
  return /^[A-ZÄÖÜ]{1,3}$/.test(normalizePrefix(value));
}

export function isKnownPrefix(value) {
  return locationByPrefix.has(normalizePrefix(value));
}

export function findLocation(value) {
  const raw = String(value ?? '').trim().toUpperCase();
  const firstPart = raw.split(/[\s-]+/)[0];
  const exact = locationByPrefix.get(firstPart) ?? locationByPrefix.get(normalizePrefix(value));
  if (exact) return { ...exact, normalizedPlate: normalizePlate(value) };
  if (!isValidPlate(value)) return null;

  const plate = normalizePlate(value);
  const candidates = plateLocations.filter((location) => plate.startsWith(location.prefix));
  const location = candidates.sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return location ? { ...location, normalizedPlate: plate } : null;
}

export function getEntryPrefix(entry) {
  const explicit = normalizePrefix(entry?.prefix ?? '');
  if (locationByPrefix.has(explicit)) return explicit;
  return findLocation(entry?.plate ?? '')?.prefix ?? '';
}

export function getCollectedPrefixes(entries = []) {
  return new Set(entries.map(getEntryPrefix).filter((prefix) => locationByPrefix.has(prefix)));
}

export function getStats(entries = []) {
  const plates = entries
    .map((entry) => entry.plate ? normalizePlate(entry.plate) : getEntryPrefix(entry))
    .filter(Boolean);
  const prefixes = getCollectedPrefixes(entries);
  const states = new Set(
    [...prefixes]
      .map((prefix) => locationByPrefix.get(prefix)?.state)
      .filter((state) => state && state !== 'Bundesweit')
  );
  const locations = entries
    .map((entry) => String(entry.location ?? '').trim().toLocaleLowerCase('de-DE'))
    .filter(Boolean);
  return {
    entries: entries.length,
    uniquePlates: new Set(plates).size,
    prefixes: prefixes.size,
    states: states.size,
    locations: new Set(locations).size
  };
}

export function getPlayerProfile(entries = []) {
  const stats = getStats(entries);
  const xp = stats.prefixes * 100 + stats.entries * 10;
  const level = Math.floor(xp / 500) + 1;
  const levelStart = (level - 1) * 500;
  const xpIntoLevel = xp - levelStart;
  return {
    xp,
    level,
    xpIntoLevel,
    xpForNextLevel: 500,
    progress: Math.min(100, Math.round((xpIntoLevel / 500) * 100))
  };
}

export function getCollectionProgress(entries = []) {
  const collected = getCollectedPrefixes(entries).size;
  const total = plateLocations.length;
  return {
    collected,
    total,
    percent: total ? Math.min(100, Math.round((collected / total) * 100)) : 0
  };
}

export function getAchievementProgress(entries = []) {
  const stats = getStats(entries);
  return achievements.map((achievement) => {
    const current = stats[achievement.metric] ?? 0;
    return {
      ...achievement,
      current,
      unlocked: current >= achievement.target,
      progress: Math.min(100, Math.round((current / achievement.target) * 100))
    };
  });
}

export function getMilestone(entries = []) {
  const count = getStats(entries).prefixes;
  let currentIndex = 0;
  milestones.forEach((milestone, index) => {
    if (count >= milestone.min) currentIndex = index;
  });
  const current = milestones[currentIndex];
  const next = milestones[currentIndex + 1] ?? null;
  const progress = next
    ? Math.min(100, Math.round(((count - current.min) / (next.min - current.min)) * 100))
    : 100;
  return { current, next, progress, count };
}
