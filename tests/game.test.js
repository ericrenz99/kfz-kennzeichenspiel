import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findLocation,
  getAchievementProgress,
  getMilestone,
  getStats,
  isValidPlate,
  normalizePlate,
  plateLocations
} from '../src/game.js';

const sighting = (plate, location = 'München') => ({ plate, location });

test('Kennzeichen werden normalisiert und validiert', () => {
  assert.equal(normalizePlate(' m-ab 1234 '), 'MAB1234');
  assert.equal(isValidPlate('M AB 1234'), true);
  assert.equal(isValidPlate('B 1234'), true);
  assert.equal(isValidPlate('123'), false);
  assert.equal(isValidPlate('M AB 12345'), false);
});

test('Kürzel werden den Orten zugeordnet', () => {
  assert.equal(findLocation('M AB 1234')?.city, 'München');
  assert.equal(findLocation('BO CH 123')?.city, 'Bochum');
  assert.equal(findLocation('HH 123')?.state, 'Hamburg');
  assert.equal(findLocation('X 123'), null);
});

test('Statistik zählt Sichtungen, unterschiedliche Kennzeichen und Orte', () => {
  const stats = getStats([
    sighting('M AB 1234', 'München'),
    sighting('mab1234', 'münchen'),
    sighting('B AB 1', 'Berlin')
  ]);
  assert.deepEqual(stats, { entries: 3, uniquePlates: 2, locations: 2 });
});

test('Errungenschaften schalten sich bei erreichen der Zielwerte frei', () => {
  const progress = getAchievementProgress([sighting('M AB 1234')]);
  const first = progress.find((achievement) => achievement.id === 'first-sighting');
  const five = progress.find((achievement) => achievement.id === 'five-sightings');
  assert.equal(first.unlocked, true);
  assert.equal(first.progress, 100);
  assert.equal(five.unlocked, false);
  assert.equal(five.current, 1);
  assert.equal(five.progress, 20);
});

test('Meilensteine zeigen aktuelles Level und nächsten Fortschritt', () => {
  const start = getMilestone([]);
  assert.equal(start.current.title, 'Neugieriger Beobachter');
  assert.equal(start.next.min, 5);

  const collector = getMilestone(Array.from({ length: 5 }, () => sighting('M AB 1234')));
  assert.equal(collector.current.title, 'Kennzeichen-Sammler');
  assert.equal(collector.next.min, 10);
  assert.equal(collector.progress, 0);

  const finalLevel = getMilestone(Array.from({ length: 50 }, () => sighting('M AB 1234')));
  assert.equal(finalLevel.current.title, 'Legende der Landstraße');
  assert.equal(finalLevel.next, null);
  assert.equal(finalLevel.progress, 100);
});

test('Ortsdaten haben eindeutige Kürzel und vollständige Infos', () => {
  const prefixes = plateLocations.map((location) => location.prefix);
  assert.equal(new Set(prefixes).size, prefixes.length);
  for (const location of plateLocations) {
    assert.ok(location.prefix.length > 0);
    assert.ok(location.city.length > 0);
    assert.ok(location.description.length > 0);
    assert.ok(location.fact.length > 0);
  }
});
