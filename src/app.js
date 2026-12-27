import {
  findLocation,
  getAchievementProgress,
  getMilestone,
  getStats,
  isValidPlate,
  normalizePlate,
  plateLocations
} from './game.js';

const STORAGE_KEY = 'kfz-kennzeichenspiel.entries.v1';
const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const form = document.querySelector('#sighting-form');
const plateInput = document.querySelector('#plate');
const locationInput = document.querySelector('#location');
const dateInput = document.querySelector('#date');
const noteInput = document.querySelector('#note');
const formStatus = document.querySelector('#form-status');
const collectionList = document.querySelector('#collection-list');
const collectionCount = document.querySelector('#collection-count');
const achievementGrid = document.querySelector('#achievement-grid');
const locationGrid = document.querySelector('#location-grid');
const locationSearch = document.querySelector('#location-search');
const locationSuggestions = document.querySelector('#location-suggestions');
const statEntries = document.querySelector('#stat-entries');
const statUnique = document.querySelector('#stat-unique');
const statLocations = document.querySelector('#stat-locations');
const nextMilestoneLabel = document.querySelector('#next-milestone-label');
const milestoneTitle = document.querySelector('#milestone-title');
const milestoneDescription = document.querySelector('#milestone-description');
const milestoneProgress = document.querySelector('#milestone-progress');
const milestoneProgressText = document.querySelector('#milestone-progress-text');

let entries = loadEntries();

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
      .filter((entry) => entry && typeof entry.plate === 'string' && isValidPlate(entry.plate))
      .map((entry) => ({
        id: String(entry.id ?? createId()),
        plate: normalizePlate(entry.plate),
        location: String(entry.location ?? 'Unbekannter Ort'),
        date: String(entry.date ?? ''),
        note: String(entry.note ?? ''),
        createdAt: String(entry.createdAt ?? '')
      }));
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

function renderStats() {
  const stats = getStats(entries);
  const milestone = getMilestone(entries);
  statEntries.textContent = stats.entries;
  statUnique.textContent = stats.uniquePlates;
  statLocations.textContent = stats.locations;
  nextMilestoneLabel.textContent = milestone.next ? milestone.next.title : 'Alle Level erreicht';
  collectionCount.textContent = `${stats.entries} ${stats.entries === 1 ? 'Sichtung' : 'Sichtungen'} · ${stats.uniquePlates} unterschiedliche Kennzeichen`;
}

function renderCollection() {
  if (entries.length === 0) {
    collectionList.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon" aria-hidden="true">✓</span>
        <h3>Dein Album wartet auf die erste Sichtung</h3>
        <p>Trage oben ein Kennzeichen ein, das dir untergekommen ist.</p>
        <a class="text-link" href="#sichten">Sichtung erfassen</a>
      </div>
    `;
    return;
  }

  collectionList.innerHTML = entries.map((entry) => {
    const location = findLocation(entry.plate);
    const origin = location
      ? `Kürzel ${location.prefix} · ${location.city}, ${location.state}`
      : 'Dieses Kürzel ist noch nicht in der Wissensdatenbank.';
    const note = entry.note ? `<p class="plate-card__note">${escapeHtml(entry.note)}</p>` : '';
    return `
      <article class="plate-card">
        <div class="plate-card__top">
          <span class="plate-number">${escapeHtml(entry.plate)}</span>
          <button class="icon-button" type="button" data-delete-id="${escapeHtml(entry.id)}" aria-label="Sichtung ${escapeHtml(entry.plate)} löschen">Löschen</button>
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
    ? `${milestone.count} von ${milestone.next.min} Sichtungen für „${milestone.next.title}“`
    : 'Du hast alle Meilensteine erreicht.';
}

function renderLocationDirectory() {
  const query = locationSearch.value.trim().toLocaleLowerCase('de-DE');
  const filteredLocations = plateLocations.filter((location) => {
    const searchable = `${location.prefix} ${location.city} ${location.state}`.toLocaleLowerCase('de-DE');
    return searchable.includes(query);
  });

  if (filteredLocations.length === 0) {
    locationGrid.innerHTML = '<p class="empty-search">Kein Ort gefunden. Versuche ein anderes Kürzel oder einen anderen Ort.</p>';
    return;
  }

  locationGrid.innerHTML = filteredLocations.map((location) => `
    <article class="location-card">
      <div class="location-card__top">
        <span class="location-card__prefix">${escapeHtml(location.prefix)}</span>
        <span class="location-card__state">${escapeHtml(location.state)}</span>
      </div>
      <h3>${escapeHtml(location.city)}</h3>
      <p>${escapeHtml(location.description)}</p>
      <details>
        <summary>Kennzeichen-Fakt</summary>
        <p>${escapeHtml(location.fact)}</p>
      </details>
      <button class="text-link" type="button" data-use-prefix="${escapeHtml(location.prefix)}" data-city="${escapeHtml(location.city)}">Im Formular nutzen</button>
    </article>
  `).join('');
}

function render() {
  renderStats();
  renderCollection();
  renderAchievements();
  renderMilestone();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const plate = normalizePlate(plateInput.value);
  const location = locationInput.value.trim();
  const date = dateInput.value;
  const note = noteInput.value.trim();

  if (!isValidPlate(plate)) {
    showStatus('Bitte gib ein gültiges deutsches Kennzeichen ein, zum Beispiel M AB 1234.', 'error');
    plateInput.focus();
    return;
  }
  if (!location) {
    showStatus('Bitte gib den Ort an, an dem du das Kennzeichen gesehen hast.', 'error');
    locationInput.focus();
    return;
  }
  if (!date) {
    showStatus('Bitte wähle das Datum der Sichtung.', 'error');
    dateInput.focus();
    return;
  }

  const previousEntries = entries;
  entries = [{
    id: createId(),
    plate,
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
  showStatus(`${plate} wurde zu deiner Sammlung hinzugefügt.`, 'success');
  render();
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

locationGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-use-prefix]');
  if (!button) return;
  plateInput.value = `${button.dataset.usePrefix} 1234`;
  locationInput.value = button.dataset.city;
  document.querySelector('#sichten').scrollIntoView({ behavior: 'smooth', block: 'start' });
  plateInput.focus({ preventScroll: true });
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  entries = loadEntries();
  render();
});

locationSuggestions.innerHTML = plateLocations.map((location) => `
  <option value="${escapeHtml(location.city)}">${escapeHtml(location.state)}</option>
`).join('');
dateInput.value = getToday();
dateInput.max = getToday();
renderLocationDirectory();
render();
