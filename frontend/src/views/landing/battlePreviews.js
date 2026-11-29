// Crops from the game itself, captured on an isolated database with fictional players.
import coopFr from '../../assets/landing/coop-battle-fr.webp';
import coopEn from '../../assets/landing/coop-battle-en.webp';
import handFr from '../../assets/landing/coop-hand-fr.webp';
import handEn from '../../assets/landing/coop-hand-en.webp';
import roomFr from '../../assets/landing/coop-room-fr.webp';
import roomEn from '../../assets/landing/coop-room-en.webp';
import duelFr from '../../assets/landing/duel-battle-fr.webp';
import duelEn from '../../assets/landing/duel-battle-en.webp';
import soloFr from '../../assets/landing/solo-battle-fr.webp';
import soloEn from '../../assets/landing/solo-battle-en.webp';

export const battlePreviews = {
  coop: { fr: { src: coopFr, width: 920, height: 419 }, en: { src: coopEn, width: 920, height: 419 } },
  hand: { fr: { src: handFr, width: 700, height: 376 }, en: { src: handEn, width: 700, height: 349 } },
  room: { fr: { src: roomFr, width: 576, height: 235 }, en: { src: roomEn, width: 576, height: 235 } },
  duel: { fr: { src: duelFr, width: 820, height: 376 }, en: { src: duelEn, width: 820, height: 376 } },
  solo: { fr: { src: soloFr, width: 860, height: 394 }, en: { src: soloEn, width: 860, height: 394 } },
};
