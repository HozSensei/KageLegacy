import akihaPortrait from '../../assets/landing/coop-aspirant-1.webp';
import renPortrait from '../../assets/landing/coop-aspirant-2.webp';
import soraPortrait from '../../assets/landing/coop-aspirant-3.webp';

// Local snapshots for the public demonstrations. No store or API is involved.
const ninja = {
  rank: 'Aspirant ninja',
  level: 1,
  hp: 106,
  maxHp: 106,
  chakra: 3,
  maxChakra: 3,
};
export const akiha = { ...ninja, name: 'Akiha', portrait: akihaPortrait, hp: 84, factionId: 'kareno', profile: { avatarId: 'aspirant-1-1' } };
export const ren = { ...ninja, name: 'Ren', portrait: renPortrait, hp: 96, factionId: 'midorihara', profile: { avatarId: 'aspirant-1-2' } };
export const sora = { ...ninja, name: 'Sora', portrait: soraPortrait, factionId: 'oborohama', profile: { avatarId: 'aspirant-1-3' } };
export const ronin = { nameFr: 'Rônin des Brumes', nameEn: 'Mist Ronin', hp: 125, maxHp: 155 };
export const scout = { nameFr: 'Éclaireur Kurogane', nameEn: 'Kurogane Scout', hp: 185, maxHp: 185 };
export const warden = { nameFr: 'Gardien de la Cloche Creuse', nameEn: 'Hollow Bell Warden', hp: 292, maxHp: 340, boss: true };
