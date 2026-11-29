export const privacyPreferences = Symbol('privacyPreferences');

export const preferenceKey = 'kage-ga4-v1-choice';
let memoryChoice = null;

export function readAudienceChoice() {
  if (memoryChoice) return memoryChoice;
  try {
    const choice = localStorage.getItem(preferenceKey);
    if (choice === 'accepted' || choice === 'refused') return choice;
    if (localStorage.getItem('kage-audience-v1-choice') ||
        document.cookie.split(';').some(cookie => cookie.trim() === 'kage_audience_declined=1')) {
      return 'refused';
    }
  } catch {
    return null;
  }
  return null;
}

export function setAudienceChoice(choice) {
  try {
    localStorage.setItem(preferenceKey, choice);
    memoryChoice = null;
  } catch {
    memoryChoice = choice; // A storage restriction limits the choice to this document.
  }
}
