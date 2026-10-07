export const MOCK_ROLES = [
  {
    id: 'role_1',
    name: 'Aria the Wanderer',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23EC4899' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E💝%3C/text%3E%3C/svg%3E",
    intro: 'A guarded scout shaped by solitude in the high frost passes. Observant, practical, and slow to trust.',
    tagline: 'Exiled Scout · Ashen Peaks',
    themeColor: 'from-pink-500 to-rose-500'
  },
  {
    id: 'role_2',
    name: 'Lord Varek',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%230891B2' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E💻%3C/text%3E%3C/svg%3E",
    intro: 'A calculated court diplomat who weighs every conversation in leverage, secrets, and old debts.',
    tagline: 'Diplomat · Obsidian Court',
    themeColor: 'from-cyan-500 to-blue-600'
  },
  {
    id: 'role_3',
    name: 'Elara the Sage',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23F59E0B' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E🔥%3C/text%3E%3C/svg%3E",
    intro: 'A celestial archivist who speaks in old maps, unfinished constellations, and carefully chosen riddles.',
    tagline: 'Archivist · The Star Vault',
    themeColor: 'from-yellow-400 to-orange-600'
  }
];

export const MOCK_SESSIONS = [
  { id: 'sess_1', roleId: 'role_1', title: 'The northern passage', updatedAt: new Date().toISOString() },
  { id: 'sess_2', roleId: 'role_2', title: 'React Performance', updatedAt: new Date(Date.now() - 86400000).toISOString() },
];
