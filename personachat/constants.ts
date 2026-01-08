export const API_BASE_URL = 'http://localhost:8000/api';

// Toggle this to false to use the real API
export const USE_MOCK_DATA = false; 

export const MOCK_ROLES = [
  {
    id: 'role_1',
    name: '艾莉 (Ally)',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23EC4899' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E💝%3C/text%3E%3C/svg%3E",
    intro: '你的贴心AI助手，擅长情感倾听与日常建议。性格温柔体贴，偶尔会开个小玩笑。',
    tagline: '随时随地，倾听你的心声',
    themeColor: 'from-pink-500 to-rose-500'
  },
  {
    id: 'role_2',
    name: '代码极客 (Neo)',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%230891B2' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E💻%3C/text%3E%3C/svg%3E",
    intro: '资深全栈架构师，逻辑严密，说话直击要害。帮你解决最棘手的Bug。',
    tagline: 'Talk is cheap, show me the code.',
    themeColor: 'from-cyan-500 to-blue-600'
  },
  {
    id: 'role_3',
    name: '赛博游侠 (V)',
    avatar: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23F59E0B' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='80' fill='white'%3E🔥%3C/text%3E%3C/svg%3E",
    intro: '来自2077年的自由雇佣兵，性格叛逆，痛恨大公司。',
    tagline: '城市燃烧的烟火，是我眼中的风景。',
    themeColor: 'from-yellow-400 to-orange-600'
  }
];

export const MOCK_SESSIONS = [
  { id: 'sess_1', roleId: 'role_1', title: '关于周末的计划', updatedAt: new Date().toISOString() },
  { id: 'sess_2', roleId: 'role_2', title: 'React Performance', updatedAt: new Date(Date.now() - 86400000).toISOString() },
];