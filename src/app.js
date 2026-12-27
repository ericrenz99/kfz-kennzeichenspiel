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
} from './game.js';

const STORAGE_KEY = 'kfz-kennzeichenspiel.entries.v1';
const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});
const statusLabels = {
  aktuell: 'Aktiv',
  historisch: 'Historisch',
  auslaufend: 'Auslaufend'
};

const form = document.querySelector('#sighting-form');
const prefixInput = document.querySelector('#prefix');
const locationInput = document.querySelector('#location');
const dateInput = document.querySelector('#date');
const noteInput = document.querySelector('#note');
const formStatus = document.querySelector('#form-status');
const prefixHint = document.querySelector('#prefix-hint');
const collectionList = document.querySelector('#collection-list');
const collectionCount = document.querySelector('#collection-count');
const achievementGrid = document.querySelector('#achievement-grid');
const locationGrid = document.querySelector('#location-grid');
const locationSearch = document.querySelector('#location-search');
const stateFilter = document.querySelector('#state-filter');
const collectionFilter = document.querySelector('#collection-filter');
const atlasCount = document.querySelector('#atlas-count');
const prefixSuggestions = document.querySelector('#prefix-suggestions');
const locationSuggestions = document.querySelector('#location-suggestions');
const statEntries = document.querySelector('#stat-entries');
const statPrefixes = document.querySelector('#stat-prefixes');
const statProgress = document.querySelector('#stat-progress');
const statLevel = document.querySelector('#stat-level');
const hudLevel = document.querySelector('#hud-level');
const hudXp = document.querySelector('#hud-xp');
const hudXpProgress = document.querySelector('#hud-xp-progress');
const hudTitle = document.querySelector('#hud-title');
const rewardToast = document.querySelector('#reward-toast');
const randomPrefixButton = document.querySelector('#random-prefix');
const milestoneTitle = document.querySelector('#milestone-title');
const milestoneDescription = document.querySelector('#milestone-description');
const milestoneProgress = document.querySelector('#milestone-progress');
const milestoneProgressText = document.querySelector('#milestone-progress-text');

let entries = loadEntries();
let rewardTimeout;

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getToday() {
  const now = new Date();
  const localTime = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 10);
}

function loadEntries() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored
      .filter((entry) => entry && (typeof entry.prefix === 'string' || typeof entry.plate === 'string'))
      .map((entry) => {
        const prefix = getEntryPrefix(entry);
        if (!prefix) return null;
        return {
          id: String(entry.id ?? createId()),
          prefix,
          plate: typeof entry.plate === 'string' ? normalizePlate(entry.plate) : '',
          location: String(entry.location ?? 'Unbekannter Ort'),
          date: String(entry.date ?? ''),
          note: String(entry.note ?? ''),
          createdAt: String(entry.createdAt ?? '')
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function saveEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    showStatus('Die Sammlung konnte nicht im Browser gespeichert werden.', 'error');
    return false;
  }
}

function showStatus(message, type = '') {
  formStatus.textContent = message;
  formStatus.className = `form-status${type ? ` is-${type}` : ''}`;
}

function escapeHtml(value) {
  const replacements = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function formatDate(value) {
  if (!value) return 'Ohne Datum';
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return dateFormatter.format(date);
}

function showReward(message) {
  rewardToast.textContent = message;
  rewardToast.hidden = false;
  rewardToast.classList.remove('is-visible');
  void rewardToast.offsetWidth;
  rewardToast.classList.add('is-visible');
  clearTimeout(rewardTimeout);
  rewardTimeout = setTimeout(() => {
    rewardToast.classList.remove('is-visible');
    rewardToast.hidden = true;
  }, 3500);
}

function renderGameHud() {
  const player = getPlayerProfile(entries);
  const milestone = getMilestone(entries);
  hudLevel.textContent = `Level ${player.level}`;
  hudTitle.textContent = milestone.current.title;
  hudXp.textContent = `${player.xpIntoLevel} / ${player.xpForNextLevel} XP`;
  hudXpProgress.style.width = `${player.progress}%`;
}

function renderStats() {
  const stats = getStats(entries);
  const progress = getCollectionProgress(entries);
  const milestone = getMilestone(entries);
  statEntries.textContent = stats.entries;
  statPrefixes.textContent = `${progress.collected} / ${progress.total}`;
  statProgress.textContent = `${progress.percent} %`;
  statLevel.textContent = milestone.current.title;
  collectionCount.textContent = `${stats.entries} ${stats.entries === 1 ? 'Sichtung' : 'Sichtungen'} · ${stats.prefixes} Kürzel entdeckt`;
}

function renderCollection() {
  if (entries.length === 0) {
    collectionList.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon" aria-hidden="true">✓</span>
        <h3>Dein Atlas wartet auf die erste Entdeckung</h3>
        <p>Gib oben ein Kürzel ein, das dir untergekommen ist.</p>
        <a class="text-link" href="#sichten">Kürzel erfassen</a>
      </div>
    `;
    return;
  }

  collectionList.innerHTML = entries.map((entry) => {
    const prefix = getEntryPrefix(entry);
    const location = findLocation(prefix) ?? findLocation(entry.plate);
    const origin = location
      ? `${location.city} · ${location.state}`
      : 'Dieses Kürzel ist noch nicht im Atlas.';
    const fullPlate = entry.plate ? `<span class="plate-card__full">${escapeHtml(entry.plate)}</span>` : '';
    const note = entry.note ? `<p class="plate-card__note">${escapeHtml(entry.note)}</p>` : '';
    return `
      <article class="plate-card">
        <div class="plate-card__top">
          <span class="plate-number">${escapeHtml(prefix)}</span>
          ${fullPlate}
          <button class="icon-button" type="button" data-delete-id="${escapeHtml(entry.id)}" aria-label="Sichtung ${escapeHtml(prefix)} löschen">Löschen</button>
        </div>
        <div class="plate-card__meta">
          <span>${escapeHtml(entry.location)}</span>
          <time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatDate(entry.date))}</time>
        </div>
        <p class="plate-card__origin">${escapeHtml(origin)}</p>
        ${note}
      </article>
    `;
  }).join('');
}

function renderAchievements() {
  const progress = getAchievementProgress(entries);
  achievementGrid.innerHTML = progress.map((achievement) => `
    <article class="achievement-card${achievement.unlocked ? ' is-unlocked' : ''}">
      <div class="achievement-card__top">
        <span class="achievement-card__badge" aria-hidden="true">${escapeHtml(achievement.badge)}</span>
        <span class="achievement-card__status">${achievement.unlocked ? 'Freigeschaltet' : `${Math.min(achievement.current, achievement.target)}/${achievement.target}`}</span>
      </div>
      <h3>${escapeHtml(achievement.title)}</h3>
      <p>${escapeHtml(achievement.description)}</p>
      <div class="progress-track" aria-label="Fortschritt: ${achievement.progress} Prozent">
        <span style="width: ${achievement.progress}%"></span>
      </div>
    </article>
  `).join('');
}

function renderMilestone() {
  const milestone = getMilestone(entries);
  milestoneTitle.textContent = milestone.current.title;
  milestoneDescription.textContent = milestone.current.description;
  milestoneProgress.style.width = `${milestone.progress}%`;
  milestoneProgressText.textContent = milestone.next
    ? `${milestone.count} von ${milestone.next.min} Kürzeln für „${milestone.next.title}“`
    : 'Du hast alle Meilensteine erreicht.';
}

function renderLocationDirectory() {
  const query = locationSearch.value.trim().toLocaleLowerCase('de-DE');
  const selectedState = stateFilter.value;
  const selectedCollection = collectionFilter.value;
  const discovered = getCollectedPrefixes(entries);
  const filteredLocations = plateLocations.filter((location) => {
    const searchable = `${location.prefix} ${location.city} ${location.state} ${location.origin}`.toLocaleLowerCase('de-DE');
    const matchesQuery = searchable.includes(query);
    const matchesState = selectedState === 'all' || location.state === selectedState;
    const matchesCollection = selectedCollection === 'all'
      || (selectedCollection === 'discovered' && discovered.has(location.prefix))
      || (selectedCollection === 'open' && !discovered.has(location.prefix));
    return matchesQuery && matchesState && matchesCollection;
  });

  atlasCount.textContent = `${filteredLocations.length} von ${plateLocations.length} Kürzeln`;
  if (filteredLocations.length === 0) {
    locationGrid.innerHTML = '<p class="empty-search">Kein Kürzel gefunden. Passe Suche oder Filter an.</p>';
    return;
  }

  locationGrid.innerHTML = filteredLocations.map((location) => {
    const isDiscovered = discovered.has(location.prefix);
    return `
      <article class="location-card${isDiscovered ? ' is-discovered' : ''}">
        <div class="location-card__top">
          <span class="location-card__prefix">${escapeHtml(location.prefix)}</span>
          <span class="location-card__state">${escapeHtml(location.state)}</span>
        </div>
        <h3>${escapeHtml(location.city)}</h3>
        <p>Herkunft: ${escapeHtml(location.origin)}</p>
        <div class="location-card__footer">
          <span class="location-card__status">${isDiscovered ? '✓ Entdeckt' : '○ Offen'} · ${escapeHtml(statusLabels[location.status] ?? location.status)}</span>
          <button class="text-link" type="button" data-use-prefix="${escapeHtml(location.prefix)}" data-city="${escapeHtml(location.city)}">Sichtung</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderPrefixSuggestions() {
  prefixSuggestions.innerHTML = plateLocations.map((location) => `
    <option value="${escapeHtml(location.prefix)}">${escapeHtml(location.city)}</option>
  `).join('');
}

function renderLocationSuggestions() {
  const cities = [...new Set(plateLocations.map((location) => location.city))]
    .sort((a, b) => a.localeCompare(b, 'de'));
  locationSuggestions.innerHTML = cities.map((city) => `<option value="${escapeHtml(city)}"></option>`).join('');
}

function renderStateFilter() {
  const states = [...new Set(plateLocations.map((location) => location.state))]
    .sort((a, b) => a.localeCompare(b, 'de'));
  stateFilter.innerHTML = '<option value="all">Alle Bundesländer</option>'
    + states.map((state) => `<option value="${escapeHtml(state)}">${escapeHtml(state)}</option>`).join('');
}

function updatePrefixHint() {
  const prefix = normalizePrefix(prefixInput.value);
  if (!prefix) {
    prefixHint.textContent = 'Gib ein Kürzel ein, zum Beispiel M oder HH.';
    prefixHint.classList.remove('is-error');
    return;
  }
  const location = isKnownPrefix(prefix) ? findLocation(prefix) : null;
  prefixHint.textContent = location
    ? `${location.prefix} · ${location.city} · ${location.state}`
    : 'Dieses Kürzel ist noch nicht im Atlas.';
  prefixHint.classList.toggle('is-error', !location);
}

function render() {
  renderGameHud();
  renderStats();
  renderCollection();
  renderAchievements();
  renderMilestone();
  renderLocationDirectory();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const prefix = normalizePrefix(prefixInput.value);
  const location = locationInput.value.trim() || 'Unbekannter Ort';
  const date = dateInput.value || getToday();
  const note = noteInput.value.trim();

  if (!isValidPrefix(prefix) || !isKnownPrefix(prefix)) {
    showStatus('Bitte gib ein gültiges Kürzel aus dem Atlas ein, zum Beispiel M oder HH.', 'error');
    prefixInput.focus();
    return;
  }

  const previousEntries = entries;
  const previousProfile = getPlayerProfile(entries);
  const isNewDiscovery = !getCollectedPrefixes(entries).has(prefix);
  entries = [{
    id: createId(),
    prefix,
    plate: '',
    location,
    date,
    note,
    createdAt: new Date().toISOString()
  }, ...entries];

  if (!saveEntries()) {
    entries = previousEntries;
    render();
    return;
  }

  form.reset();
  dateInput.value = getToday();
  updatePrefixHint();
  showStatus(`${prefix} wurde zu deiner Sammlung hinzugefügt.`, 'success');
  render();
  const player = getPlayerProfile(entries);
  const xpGain = player.xp - previousProfile.xp;
  const message = player.level > previousProfile.level
    ? `Level ${player.level} erreicht! +${xpGain} XP`
    : isNewDiscovery
      ? `+${xpGain} XP · ${prefix} entdeckt!`
      : `+${xpGain} XP · Sichtung gespeichert!`;
  showReward(message);
});

prefixInput.addEventListener('input', updatePrefixHint);

randomPrefixButton.addEventListener('click', () => {
  const discovered = getCollectedPrefixes(entries);
  const openLocations = plateLocations.filter((location) => !discovered.has(location.prefix));
  const pool = openLocations.length > 0 ? openLocations : plateLocations;
  const target = pool[Math.floor(Math.random() * pool.length)];
  prefixInput.value = target.prefix;
  locationInput.value = target.city;
  updatePrefixHint();
  showStatus(`Zufallsziel: ${target.prefix} · ${target.city}`, '');
  prefixInput.focus();
});

collectionList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-id]');
  if (!button) return;
  const previousEntries = entries;
  entries = entries.filter((entry) => entry.id !== button.dataset.deleteId);
  if (!saveEntries()) {
    entries = previousEntries;
    render();
    return;
  }
  showStatus('Die Sichtung wurde entfernt.', 'success');
  render();
});

locationSearch.addEventListener('input', renderLocationDirectory);
stateFilter.addEventListener('change', renderLocationDirectory);
collectionFilter.addEventListener('change', renderLocationDirectory);

locationGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-use-prefix]');
  if (!button) return;
  prefixInput.value = button.dataset.usePrefix;
  locationInput.value = button.dataset.city;
  updatePrefixHint();
  document.querySelector('#sichten').scrollIntoView({ behavior: 'smooth', block: 'start' });
  prefixInput.focus({ preventScroll: true });
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  entries = loadEntries();
  render();
});

dateInput.value = getToday();
dateInput.max = getToday();
renderPrefixSuggestions();
renderLocationSuggestions();
renderStateFilter();
updatePrefixHint();
render();
