/* 英文分站（/en/）平台定义：Phase 1 首期 3 个社交平台 + baby names 4 主题。
   品类化表述不碰 IP 专属词（平台名仅作标签用，页面文案用 "short-form video app" 类通用品类描述）。
   cat: social | baby；brand 固定 qbadi（title 后缀 | qbadi）。 */
export const EN_PLATFORMS = {
  instagram: {
    name: 'Instagram',
    kind: 'social',
    catDesc: 'Aesthetic, cute and edgy username ideas for photo-first profiles — handles that read clean in a bio line.',
    tip: 'Short, lowercase, one-word handles age best; add a separator only when the clean form is taken.',
    maxLen: 20,
  },
  tiktok: {
    name: 'TikTok',
    kind: 'social',
    catDesc: 'Catchy, punchy username ideas for short-form video profiles — memorable in a comment thread and easy to tag.',
    tip: 'Two-beat names with a repeatable hook get tagged and remembered faster than long descriptive ones.',
    maxLen: 20,
  },
  discord: {
    name: 'Discord',
    kind: 'social',
    catDesc: 'Gaming-adjacent and community-friendly username ideas — display names that fit servers without clashing.',
    tip: 'Display names can carry spaces and caps; pick one that reads well next to other members in a member list.',
    maxLen: 24,
  },
};

export const EN_ADJS = {
  best: { name: 'Best', blurb: 'the strongest all-round picks' },
  aesthetic: { name: 'Aesthetic', blurb: 'soft, visual-first picks' },
  cool: { name: 'Cool', blurb: 'edgy, confident picks' },
  cute: { name: 'Cute', blurb: 'playful, friendly picks' },
};

export const EN_TYPES = {
  instagram: 'usernames',
  tiktok: 'usernames',
  discord: 'usernames',
};

/* baby names 主题池：主题命名（kind: baby），主题=公开常识分类，零编造 */
export const EN_BABY_THEMES = {
  nature: {
    name: 'Nature-Inspired',
    catDesc: 'Baby names drawn from the natural world — plants, weather, landscapes and seasons.',
    tip: 'Nature names read well across ages: soft as a baby, grounded as an adult.',
    maxLen: 20,
  },
  royal: {
    name: 'Royal & Classic',
    catDesc: 'Timeless names with royal and literary pedigree — carried by kings, queens and classic novels.',
    tip: 'Classic names shorten well: full form for the certificate, short form for everyday.',
    maxLen: 20,
  },
  'one-syllable': {
    name: 'One-Syllable',
    catDesc: 'Single-beat names that pair cleanly with any middle name and never get twisted into nicknames.',
    tip: 'One syllable + one syllable middle name makes a balanced full name on any form.',
    maxLen: 20,
  },
  unisex: {
    name: 'Unisex',
    catDesc: 'Names that work for any gender — modern picks that keep doors open on the birth announcement.',
    tip: 'Unisex names are easiest to pair with family middle names without duplicating style.',
    maxLen: 20,
  },
};
