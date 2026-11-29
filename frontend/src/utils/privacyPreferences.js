export const privacyPreferences = Symbol('privacyPreferences');

const key = 'kage-audience-v1-choice';
let currentChoice = null;

export function readAudienceChoice() {
  try {
    return localStorage.getItem(key);
  } catch {
    return currentChoice;
  }
}

export function setAudienceChoice(choice) {
  currentChoice = choice;
  try {
    if (choice) localStorage.setItem(key, choice);
    else localStorage.removeItem(key);
  } catch {
    // The current tab still keeps the choice in memory.
  }
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `kage_audience_declined=${choice ? '1' : ''}; Path=/; SameSite=Strict; Max-Age=${choice ? 2592000 : 0}${secure}`;
}

export function audienceDeclined() {
  return Boolean(currentChoice || readAudienceChoice());
}
