import akihaPortrait from '../../assets/landing/coop-aspirant-1.webp';
import renPortrait from '../../assets/landing/coop-aspirant-2.webp';
import soraPortrait from '../../assets/landing/coop-aspirant-3.webp';

// Level-five allocations from REAL_MISSION_PROFILES (faible).
// Combat adds each allocation's HP bonus to the base 100 HP.
const baseArts = { taijutsu: 0, ninjutsu: 0, genjutsu: 0, medicine: 0 };
const ninja = {
  rank: 'Genin',
  level: 5,
  hp: 105,
  maxHp: 105,
  chakra: 3,
  maxChakra: 3,
};
export const akiha = { ...ninja, name: 'Akiha', stats: { ...baseArts, taijutsu: 6 }, portrait: akihaPortrait, hp: 84, factionId: 'kareno', profile: { avatarId: 'aspirant-1-1' } };
export const ren = { ...ninja, name: 'Ren', stats: { ...baseArts, ninjutsu: 6 }, maxHp: 104, portrait: renPortrait, hp: 96, factionId: 'midorihara', profile: { avatarId: 'aspirant-1-2' } };
export const sora = { ...ninja, name: 'Sora', stats: { ...baseArts, genjutsu: 6 }, portrait: soraPortrait, factionId: 'oborohama', profile: { avatarId: 'aspirant-1-3' } };
export const ronin = { nameFr: 'Rônin des Brumes', nameEn: 'Mist Ronin', hp: 125, maxHp: 155 };
export const scout = { nameFr: 'Éclaireur Kurogane', nameEn: 'Kurogane Scout', hp: 185, maxHp: 185 };
export const warden = { nameFr: 'Gardien de la Cloche Creuse', nameEn: 'Hollow Bell Warden', hp: 292, maxHp: 340, boss: true };
