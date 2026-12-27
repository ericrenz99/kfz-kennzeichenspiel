import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findLocation,
  getAchievementProgress,
  getCollectedPrefixes,
  getCollectionProgress,
  getEntryPrefix,
  getMilestone,
  getPlayerProfile,
  getStats,
  isKnownPrefix,
  isValidPrefix,
  normalizePlate,
  normalizePrefix,
  plateLocations
} from '../src/game.js';

test('Kürzel und alte vollständige Kennzeichen werden normalisiert', () => {
  assert.equal(normalizePrefix(' m '), 'M');
  assert.equal(normalizePrefix(' hh '), 'HH');
  assert.equal(normalizePlate(' m-ab 1234 '), 'MAB1234');
  assert.equal(isValidPrefix('M'), true);
  assert.equal(isValidPrefix('WÜ'), true);
  assert.equal(isValidPrefix('123'), false);
  assert.equal(isValidPrefix('M AB 1234'), false);
});

test('Der Atlas enthält ein vollständiges, eindeutiges Kürzelverzeichnis', () => {
  assert.ok(plateLocations.length >= 700);
  const prefixes = plateLocations.map((location) => location.prefix);
  assert.equal(new Set(prefixes).size, prefixes.length);
  for (const location of plateLocations) {
    assert.match(location.prefix, /^[A-ZÄÖÜ]{1,3}$/);
    assert.ok(location.city.length > 0);
    assert.ok(location.state.length > 0);
    assert.ok(location.origin.length > 0);
    assert.ok(['aktuell', 'historisch', 'auslaufend'].includes(location.status));
  }
  for (const prefix of ['A', 'B', 'M', 'HH', 'Y', 'THW', 'ÖHR', 'ÜB']) {
    assert.equal(isKnownPrefix(prefix), true);
  }
  assert.ok(plateLocations.some((location) => location.status === 'historisch'));
});

test('Kürzel werden den Herkunftsorten zugeordnet', () => {
  assert.match(findLocation('M')?.city ?? '', /München/);
  assert.equal(findLocation('BO CH 123')?.prefix, 'BO');
  assert.equal(findLocation('HH 123')?.state, 'Hamburg');
  assert.equal(findLocation('Y 123')?.state, 'Bundesweit');
  assert.equal(findLocation('GM')?.city, 'Oberbergischer Kreis');
  assert.equal(findLocation('GÖ')?.origin, 'Göttingen');
  assert.equal(findLocation('NOT-A-PLATE'), null);
});

test('Statistik zählt Sichtungen, entdeckte Kürzel und Bundesländer', () => {
  const entries = [
    { prefix: 'M', location: 'München' },
    { prefix: 'M', location: 'münchen' },
    { plate: 'B AB 1', location: 'Berlin' }
  ];
  const stats = getStats(entries);
  assert.equal(stats.entries, 3);
  assert.equal(stats.prefixes, 2);
  assert.equal(stats.states, 2);
  assert.equal(stats.locations, 2);
  assert.deepEqual([...getCollectedPrefixes(entries)].sort(), ['B', 'M']);
  assert.equal(getEntryPrefix(entries[2]), 'B');
});

test('Errungenschaften schalten sich bei erreichte Kürzel-Ziele frei', () => {
  const progress = getAchievementProgress([{ prefix: 'M' }]);
  const first = progress.find((achievement) => achievement.id === 'first-sighting');
  const five = progress.find((achievement) => achievement.id === 'five-unique');
  assert.equal(first.unlocked, true);
  assert.equal(first.progress, 100);
  assert.equal(five.unlocked, false);
  assert.equal(five.current, 1);
  assert.equal(five.progress, 20);
});

test('Meilensteine basieren auf unterschiedlichen entdeckten Kürzeln', () => {
  const start = getMilestone([]);
  assert.equal(start.current.title, 'Neugieriger Beobachter');
  assert.equal(start.next.min, 5);

  const collector = getMilestone(plateLocations.slice(0, 5).map((location) => ({ prefix: location.prefix })));
  assert.equal(collector.current.title, 'Kennzeichen-Sammler');
  assert.equal(collector.next.min, 10);
  assert.equal(collector.progress, 0);

  const finalEntries = Array.from(
    { length: 750 },
    (_, index) => ({ prefix: plateLocations[index % plateLocations.length].prefix })
  );
  const finalLevel = getMilestone(finalEntries);
  assert.equal(finalLevel.current.title, 'Legende der Landstraße');
  assert.equal(finalLevel.next, null);
  assert.equal(finalLevel.progress, 100);
});

test('Spieler-Profil vergibt XP und steigert Level', () => {
  const start = getPlayerProfile([]);
  assert.equal(start.level, 1);
  assert.equal(start.xp, 0);
  assert.equal(start.progress, 0);

  const entries = Array.from({ length: 5 }, (_, index) => ({ prefix: plateLocations[index].prefix }));
  const player = getPlayerProfile(entries);
  assert.equal(player.xp, 550);
  assert.equal(player.level, 2);
  assert.equal(player.xpIntoLevel, 50);
  assert.equal(player.progress, 10);
});

test('Sammlungsfortschritt zeigt entdeckte und vollständige Kürzel', () => {
  const first = getCollectionProgress([{ prefix: 'M' }]);
  assert.equal(first.collected, 1);
  assert.equal(first.total, plateLocations.length);

  const complete = getCollectionProgress(plateLocations.map((location) => ({ prefix: location.prefix })));
  assert.equal(complete.collected, complete.total);
  assert.equal(complete.percent, 100);
});
