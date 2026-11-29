// Public examples from ALL_CARDS in backend/scripts/seedCards.js (including card chains).
export const themeCards = [
  {
    "slug": "lance-de-foudre",
    "nameFr": "Lance de foudre",
    "nameEn": "Thunder Lance",
    "type": "attack",
    "statType": "ninjutsu",
    "element": "raiton",
    "rarity": "legendary",
    "baseCost": 3,
    "baseDamage": 18,
    "baseBlock": 0,
    "baseHeal": 0,
    "effects": [
      {
        "type": "apply_status",
        "status": "vulnerable",
        "duration": 1
      },
      {
        "type": "combo_previous",
        "statType": "genjutsu",
        "damage": 3
      }
    ],
    "exhaust": false,
    "descriptionFr": "Inflige 18 dégâts. Applique Vulnérable. Après Genjutsu : 3 dégâts.",
    "descriptionEn": "Deal 18 damage. Apply Vulnerable. After Genjutsu: 3 damage."
  },
  {
    "slug": "frappe-opportuniste",
    "nameFr": "Frappe opportuniste",
    "nameEn": "Opportunistic Strike",
    "type": "attack",
    "statType": "taijutsu",
    "element": null,
    "rarity": "rare",
    "baseCost": 1,
    "baseDamage": 8,
    "baseBlock": 0,
    "baseHeal": 0,
    "effects": [
      {
        "type": "bonus_if",
        "condition": "enemy_vulnerable",
        "value": 6
      },
      {
        "type": "combo_previous",
        "statType": "taijutsu",
        "damage": 2
      }
    ],
    "exhaust": false,
    "descriptionFr": "8 dégâts. +6 si l’ennemi est Vulnérable. Après Taijutsu : 2 dégâts.",
    "descriptionEn": "8 damage. +6 if the enemy is Vulnerable. After Taijutsu: 2 damage."
  },
  {
    "slug": "garde-croisee",
    "nameFr": "Garde croisée",
    "nameEn": "Cross Guard",
    "type": "defense",
    "statType": "taijutsu",
    "element": null,
    "rarity": "common",
    "baseCost": 1,
    "baseDamage": 0,
    "baseBlock": 8,
    "baseHeal": 0,
    "effects": [],
    "exhaust": false,
    "descriptionFr": "Gagne 8 d’armure.",
    "descriptionEn": "Gain 8 block."
  },
  {
    "slug": "illusion-tranchante",
    "nameFr": "Illusion tranchante",
    "nameEn": "Cutting Illusion",
    "type": "attack",
    "statType": "genjutsu",
    "element": null,
    "rarity": "common",
    "baseCost": 1,
    "baseDamage": 4,
    "baseBlock": 0,
    "baseHeal": 0,
    "effects": [
      {
        "type": "apply_status",
        "status": "weak",
        "duration": 2
      },
      {
        "type": "apply_status",
        "status": "madness",
        "duration": 1
      },
      {
        "type": "combo_previous",
        "statType": "genjutsu",
        "damage": 1
      }
    ],
    "exhaust": false,
    "descriptionFr": "Inflige 4 dégâts. Faiblesse (2 tours). Folie (1 tour). Après Genjutsu : 1 dégâts.",
    "descriptionEn": "Deal 4 damage. Weak (2 turns). Madness (1 turn). After Genjutsu: 1 damage."
  },
  {
    "slug": "elixir-clair",
    "nameFr": "Élixir clair",
    "nameEn": "Clear Elixir",
    "type": "item",
    "statType": "common",
    "element": null,
    "rarity": "rare",
    "baseCost": 1,
    "baseDamage": 0,
    "baseBlock": 0,
    "baseHeal": 10,
    "effects": [
      {
        "type": "cleanse_self"
      }
    ],
    "exhaust": true,
    "descriptionFr": "Restaure 10 PV. Purge un malus. Exhaust.",
    "descriptionEn": "Restore 10 HP. Cleanse one debuff. Exhaust."
  },
  {
    "slug": "orage-du-pic",
    "nameFr": "Orage du pic",
    "nameEn": "Peak Thunderstorm",
    "type": "attack",
    "statType": "ninjutsu",
    "element": "raiton",
    "rarity": "mythic",
    "baseCost": 4,
    "baseDamage": 32,
    "baseBlock": 0,
    "baseHeal": 0,
    "effects": [
      {
        "type": "apply_status",
        "status": "vulnerable",
        "duration": 2
      },
      {
        "type": "combo_previous",
        "statType": "medicine",
        "chakra": 2
      }
    ],
    "exhaust": false,
    "descriptionFr": "Inflige 32 dégâts. Vulnérable (2 tours). Après Médecine : 2 Chakra.",
    "descriptionEn": "Deal 32 damage. Vulnerable (2 turns). After Medicine: 2 Chakra."
  }
];
