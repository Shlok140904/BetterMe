// BetterMe user accounts, location presets, emojis & stickers constants

export const USERS = {
  prachi: {
    id: 'prachi',
    username: 'prachi',
    password: 'prachi',
    name: 'Prachi Kadam',
    shortName: 'Prachi',
    initials: 'PK',
    accent: '#7c3aed',
    defaultCity: 'Mumbai',
    defaultCountry: 'India',
    defaultTimezone: 'Asia/Kolkata',
  },
  shlok: {
    id: 'shlok',
    username: 'shlok',
    password: 'shlok',
    name: 'Shlok Raskar',
    shortName: 'Shlok',
    initials: 'SR',
    accent: '#2563eb',
    defaultCity: 'Dubai',
    defaultCountry: 'UAE',
    defaultTimezone: 'Asia/Dubai',
  },
};

export function getPartnerId(userId) {
  return userId === 'prachi' ? 'shlok' : 'prachi';
}

export const LOCATION_PRESETS = [
  { country: 'UAE', city: 'Dubai', timezone: 'Asia/Dubai', flag: '🇦🇪' },
  { country: 'UAE', city: 'Abu Dhabi', timezone: 'Asia/Dubai', flag: '🇦🇪' },
  { country: 'UAE', city: 'Sharjah', timezone: 'Asia/Dubai', flag: '🇦🇪' },
  { country: 'India', city: 'Mumbai', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'Pune', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'New Delhi', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'Bengaluru', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'Hyderabad', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'Chennai', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'India', city: 'Kolkata', timezone: 'Asia/Kolkata', flag: '🇮🇳' },
  { country: 'United Kingdom', city: 'London', timezone: 'Europe/London', flag: '🇬🇧' },
  { country: 'United States', city: 'New York', timezone: 'America/New_York', flag: '🇺🇸' },
  { country: 'United States', city: 'San Francisco', timezone: 'America/Los_Angeles', flag: '🇺🇸' },
  { country: 'United States', city: 'Chicago', timezone: 'America/Chicago', flag: '🇺🇸' },
  { country: 'Canada', city: 'Toronto', timezone: 'America/Toronto', flag: '🇨🇦' },
  { country: 'Canada', city: 'Vancouver', timezone: 'America/Vancouver', flag: '🇨🇦' },
  { country: 'Australia', city: 'Sydney', timezone: 'Australia/Sydney', flag: '🇦🇺' },
  { country: 'Australia', city: 'Melbourne', timezone: 'Australia/Melbourne', flag: '🇦🇺' },
  { country: 'Singapore', city: 'Singapore', timezone: 'Asia/Singapore', flag: '🇸🇬' },
  { country: 'Germany', city: 'Berlin', timezone: 'Europe/Berlin', flag: '🇩🇪' },
  { country: 'France', city: 'Paris', timezone: 'Europe/Paris', flag: '🇫🇷' },
  { country: 'Japan', city: 'Tokyo', timezone: 'Asia/Tokyo', flag: '🇯🇵' },
  { country: 'Saudi Arabia', city: 'Riyadh', timezone: 'Asia/Riyadh', flag: '🇸🇦' },
  { country: 'Qatar', city: 'Doha', timezone: 'Asia/Qatar', flag: '🇶🇦' },
];

export const ALL_TIMEZONES = [
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Riyadh',
  'Asia/Qatar',
  'Asia/Muscat',
  'Asia/Karachi',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Hong_Kong',
  'Asia/Bangkok',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Amsterdam',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Vancouver',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland',
  'UTC',
];

export const COMPLETED_GREEN_SHADES = [
  '#10b981',
  '#059669',
  '#34d399',
  '#047857',
  '#22c55e',
  '#16a34a',
  '#15803d',
  '#4ade80',
];

export const FINANCE_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transport / Fuel',
  'Shopping',
  'Bills & Rent',
  'Study / Books',
  'Entertainment',
  'Health & Fitness',
  'Travel',
  'Gifts / Dates',
  'Salary / Income',
  'Savings Goal',
  'Investment',
  'Other',
];

export const EMOJI_CATEGORIES = [
  {
    name: 'Smileys',
    icon: '😊',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩','😘','😗','☺️','😚',
      '😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🫡','🤐','🤨','😐','😑','😶','🫥','😏',
      '😒','🙄','😬','😮‍💨','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵',
      '🤯','🤠','🥳','🥸','😎','🤓','🧐','😕','🫤','😟','🙁','☹️','😮','😯','😲','😳','🥺','🥹','😦','😧',
      '😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀',
    ],
  },
  {
    name: 'Hearts & Love',
    icon: '❤️',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','🩷','🩵','🩶','💔','❣️','💕','💞','💓','💗','💖','💘',
      '💝','💟','♥️','🫶','🫂','💋','💌','💐','🌹','🌷','🌸','🌺','💍','💎','✨','🌟','💫','🦋','🕊️','🌈',
    ],
  },
  {
    name: 'Hands & Gestures',
    icon: '🙌',
    emojis: [
      '👍','👎','👌','🤌','🤏','✌️','🤞','🫰','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','🫵','👋','🤚',
      '🖐️','✋','🖖','🫱','🫲','👏','🙌','🫶','👐','🤲','🤝','🙏','✍️','💅','🤳','💪','🦾','🧠','👀','👁️',
    ],
  },
  {
    name: 'Goals & Study',
    icon: '🎯',
    emojis: [
      '🎯','📚','📖','📝','✏️','🖊️','🖋️','📌','📍','📎','📏','📐','💡','🔥','⚡','🚀','🏆','🥇','🥈','🥉',
      '🏅','🎖️','📈','📊','📉','💻','🖥️','⌨️','📱','⏰','⏱️','⌛','⏳','📅','🗓️','✅','✔️','❌','⭐','🌟',
      '💯','🎓','🔬','🧮','💼','💰','💳','🏦','🤑','🎉','🎊','👏','🙌','🔑','🔒','🔓','🧩','🎨','🎵','🎧',
    ],
  },
  {
    name: 'Food & Drinks',
    icon: '☕',
    emojis: [
      '☕','🍵','🧋','🥤','🧃','🥛','🍷','🥂','🍹','🍺','🍕','🍔','🍟','🌭','🥪','🌮','🌯','🥗','🍝','🍜',
      '🍲','🍛','🍣','🍱','🥟','🍤','🍚',' bread','🥐','🥯','🥞','🧇','🧀','🍳','🥓','🥩','🍗','🍎','🍊','🍋',
      '🍌','🍉','🍇','🍓','🫐','🥭','🍍','🥥','🥑','🍅','🥕','🌽','🥦','🍪','🍩','🎂','🍰','🧁','🍫','🍦',
    ].filter((e) => e.trim() !== 'bread'),
  },
  {
    name: 'Travel & Places',
    icon: '✈️',
    emojis: [
      '✈️','🛫','🛬','🚀','🚗','🚕','🚙','🚌','🚇','🚆','🚢','⛵','🛵','🚲','🏠','🏡','🏢','🏫','🏥','🏦',
      '🕌','⛪','🗼','🗽','🏖️','🏝️','🏜️','🌋','⛰️','🏔️','🏕️','🎡','🎢','🌆','🌇','🌃','🌉','🌌','🗺️','🧭',
      '🧳','🎫',' passport','🇦🇪','🇮🇳','🇬🇧','🇺🇸','🇨🇦','🇦🇺','🇸🇬','🇯🇵','🇩🇪','🇫🇷','🇮🇹','🇪🇸','🇨🇭',
    ].filter((e) => e.trim() !== 'passport'),
  },
  {
    name: 'Nature & Mood',
    icon: '🌸',
    emojis: [
      '🌞','☀️','🌤️','⛅','🌥️','🌦️','🌧️','⛈️','🌩️','🌨️','❄️','☃️','💨','🌪️','🌫️','🌈','🌙',' crescent','⭐','🌟',
      '✨','⚡','🔥','💧','🌊','🌻','🌼','🌷','🌹','🌺','🌸','🍀','☘️','🌿','🌱','🌲','🌳','🌴','🌵','🍃',
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦉','🦋',
    ].filter((e) => e.trim() !== 'crescent'),
  },
  {
    name: 'Fitness & Fun',
    icon: '💪',
    emojis: [
      '🏋️','🤸','🏃','🚶','🚴','🏊','🧘','⚽','🏀','🏈','⚾','🎾','🏐','🏸','🏓','🥊','🎮','🕹️','🎲','♟️',
      '🎬','🍿','🎤','🎧','🎸','🎹','🥁','📷','📸','🎨','🖌️','🎭','🎪','🛍️','🎁','🎈','🎀','🎉','🎊','🪩',
    ],
  },
  {
    name: 'Symbols',
    icon: '✨',
    emojis: [
      '✅','☑️','✔️','❌','❎','❗','❕','❓','❔','‼️','⁉️','💯','➕','➖','✖️','➗','💲','♻️','⚠️','🔔',
      '🔕','📣','💬','💭','🗨️','🗯️','🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','🟤','🔶','🔷','🔸','🔹','✨',
      '🎵','🎶','💤','💥','💦','💫','♾️','☮️','☀️','☾','→','←','↑','↓','↗️','↘️','↔️','🔄','🆕','🆓',
    ],
  },
];

export const STICKERS = [
  // Motivation & Goals
  { id: 's-crush-it', label: 'Crush It!', emoji: '🔥', bg: 'linear-gradient(135deg,#f97316,#ef4444)', color: '#fff', category: 'Goals' },
  { id: 's-you-got-this', label: 'You Got This', emoji: '💪', bg: 'linear-gradient(135deg,#2563eb,#7c3aed)', color: '#fff', category: 'Goals' },
  { id: 's-done', label: 'DONE ✓', emoji: '✅', bg: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', category: 'Goals' },
  { id: 's-focus', label: 'Focus Mode', emoji: '🎯', bg: 'linear-gradient(135deg,#0f172a,#334155)', color: '#fff', category: 'Goals' },
  { id: 's-level-up', label: 'Level Up!', emoji: '🚀', bg: 'linear-gradient(135deg,#06b6d4,#2563eb)', color: '#fff', category: 'Goals' },
  { id: 's-winner', label: 'Champion', emoji: '🏆', bg: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#fff', category: 'Goals' },
  { id: 's-100', label: '100% Day', emoji: '💯', bg: 'linear-gradient(135deg,#ec4899,#f43f5e)', color: '#fff', category: 'Goals' },
  { id: 's-brain', label: 'Big Brain', emoji: '🧠', bg: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: '#fff', category: 'Goals' },
  { id: 's-study', label: 'Study Time', emoji: '📚', bg: 'linear-gradient(135deg,#0ea5e9,#0284c7)', color: '#fff', category: 'Goals' },
  { id: 's-streak', label: 'On A Streak', emoji: '⚡', bg: 'linear-gradient(135deg,#eab308,#f97316)', color: '#fff', category: 'Goals' },
  { id: 's-proud', label: 'So Proud!', emoji: '🌟', bg: 'linear-gradient(135deg,#6366f1,#a855f7)', color: '#fff', category: 'Goals' },
  { id: 's-no-excuses', label: 'No Excuses', emoji: '😤', bg: 'linear-gradient(135deg,#1e293b,#475569)', color: '#fff', category: 'Goals' },

  // Moods & Feelings
  { id: 's-happy', label: 'Super Happy', emoji: '😄', bg: 'linear-gradient(135deg,#fde047,#f59e0b)', color: '#1e293b', category: 'Mood' },
  { id: 's-grateful', label: 'Grateful', emoji: '🙏', bg: 'linear-gradient(135deg,#f472b6,#ec4899)', color: '#fff', category: 'Mood' },
  { id: 's-calm', label: 'Peaceful', emoji: '🧘', bg: 'linear-gradient(135deg,#5eead4,#0d9488)', color: '#fff', category: 'Mood' },
  { id: 's-tired', label: 'Need Sleep', emoji: '😴', bg: 'linear-gradient(135deg,#312e81,#4338ca)', color: '#fff', category: 'Mood' },
  { id: 's-coffee-needed', label: 'Coffee First', emoji: '☕', bg: 'linear-gradient(135deg,#78350f,#b45309)', color: '#fff', category: 'Mood' },
  { id: 's-mindblown', label: 'Whoa!', emoji: '🤯', bg: 'linear-gradient(135deg,#9333ea,#db2777)', color: '#fff', category: 'Mood' },
  { id: 's-cool', label: 'Feeling Cool', emoji: '😎', bg: 'linear-gradient(135deg,#0891b2,#1d4ed8)', color: '#fff', category: 'Mood' },
  { id: 's-party', label: 'Celebration!', emoji: '🥳', bg: 'linear-gradient(135deg,#f43f5e,#f59e0b)', color: '#fff', category: 'Mood' },
  { id: 's-good-vibes', label: 'Good Vibes', emoji: '🌈', bg: 'linear-gradient(135deg,#3b82f6,#ec4899,#f59e0b)', color: '#fff', category: 'Mood' },
  { id: 's-tough', label: 'Tough Day', emoji: '🥹', bg: 'linear-gradient(135deg,#64748b,#334155)', color: '#fff', category: 'Mood' },
  { id: 's-blessed', label: 'Blessed', emoji: '✨', bg: 'linear-gradient(135deg,#c084fc,#818cf8)', color: '#fff', category: 'Mood' },
  { id: 's-cozy', label: 'Cozy Time', emoji: '🛋️', bg: 'linear-gradient(135deg,#fb923c,#ea580c)', color: '#fff', category: 'Mood' },

  // Love & Together
  { id: 's-miss-u', label: 'Miss You!', emoji: '💌', bg: 'linear-gradient(135deg,#fb7185,#e11d48)', color: '#fff', category: 'Love' },
  { id: 's-love-u', label: 'Sending Love', emoji: '❤️', bg: 'linear-gradient(135deg,#ef4444,#be123c)', color: '#fff', category: 'Love' },
  { id: 's-hug', label: 'Big Hug', emoji: '🫂', bg: 'linear-gradient(135deg,#f472b6,#db2777)', color: '#fff', category: 'Love' },
  { id: 's-call-me', label: 'Call Soon!', emoji: '📞', bg: 'linear-gradient(135deg,#06b6d4,#0ea5e9)', color: '#fff', category: 'Love' },
  { id: 's-date-night', label: 'Date Night', emoji: '🥂', bg: 'linear-gradient(135deg,#be185d,#7c3aed)', color: '#fff', category: 'Love' },
  { id: 's-countdown', label: 'See You Soon', emoji: '✈️', bg: 'linear-gradient(135deg,#0284c7,#4f46e5)', color: '#fff', category: 'Love' },
  { id: 's-team', label: 'Dream Team', emoji: '🤝', bg: 'linear-gradient(135deg,#2563eb,#06b6d4)', color: '#fff', category: 'Love' },
  { id: 's-heart-hands', label: 'Forever', emoji: '🫶', bg: 'linear-gradient(135deg,#f43f5e,#a855f7)', color: '#fff', category: 'Love' },

  // Lifestyle & Daily
  { id: 's-gym', label: 'Gym Done!', emoji: '🏋️', bg: 'linear-gradient(135deg,#16a34a,#15803d)', color: '#fff', category: 'Lifestyle' },
  { id: 's-water', label: 'Stay Hydrated', emoji: '💧', bg: 'linear-gradient(135deg,#38bdf8,#0284c7)', color: '#fff', category: 'Lifestyle' },
  { id: 's-savings', label: 'Saved Money!', emoji: '💰', bg: 'linear-gradient(135deg,#059669,#047857)', color: '#fff', category: 'Lifestyle' },
  { id: 's-music', label: 'Jamming', emoji: '🎧', bg: 'linear-gradient(135deg,#7c3aed,#2563eb)', color: '#fff', category: 'Lifestyle' },
  { id: 's-foodie', label: 'Yummy!', emoji: '🍕', bg: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', category: 'Lifestyle' },
  { id: 's-walk', label: 'Fresh Air', emoji: '🌿', bg: 'linear-gradient(135deg,#4ade80,#16a34a)', color: '#fff', category: 'Lifestyle' },
  { id: 's-sunset', label: 'Golden Hour', emoji: '🌇', bg: 'linear-gradient(135deg,#fb923c,#ec4899)', color: '#fff', category: 'Lifestyle' },
  { id: 's-night-owl', label: 'Night Owl', emoji: '🦉', bg: 'linear-gradient(135deg,#1e1b4b,#312e81)', color: '#fff', category: 'Lifestyle' },
  { id: 's-early-bird', label: 'Early Bird', emoji: '🌞', bg: 'linear-gradient(135deg,#facc15,#f97316)', color: '#1e293b', category: 'Lifestyle' },
  { id: 's-dubai', label: 'Dubai Vibes', emoji: '🇦🇪', bg: 'linear-gradient(135deg,#0f172a,#0284c7)', color: '#fff', category: 'Lifestyle' },
  { id: 's-india', label: 'India Vibes', emoji: '🇮🇳', bg: 'linear-gradient(135deg,#f97316,#16a34a)', color: '#fff', category: 'Lifestyle' },
  { id: 's-idea', label: 'New Idea!', emoji: '💡', bg: 'linear-gradient(135deg,#eab308,#ca8a04)', color: '#fff', category: 'Lifestyle' },

  // Cute Animals & Stamps
  { id: 's-panda', label: 'Cute Day', emoji: '🐼', bg: 'linear-gradient(135deg,#e2e8f0,#cbd5e1)', color: '#0f172a', category: 'Fun' },
  { id: 's-cat', label: 'Purrfect', emoji: '🐱', bg: 'linear-gradient(135deg,#fcd34d,#fb923c)', color: '#1e293b', category: 'Fun' },
  { id: 's-butterfly', label: 'Glow Up', emoji: '🦋', bg: 'linear-gradient(135deg,#67e8f9,#a78bfa)', color: '#0f172a', category: 'Fun' },
  { id: 's-flower', label: 'Bloom', emoji: '🌸', bg: 'linear-gradient(135deg,#fbcfe8,#f472b6)', color: '#831843', category: 'Fun' },
  { id: 's-crown', label: 'Royalty', emoji: '👑', bg: 'linear-gradient(135deg,#fbbf24,#d97706)', color: '#1e293b', category: 'Fun' },
  { id: 's-note', label: 'Important!', emoji: '📌', bg: 'linear-gradient(135deg,#ef4444,#b91c1c)', color: '#fff', category: 'Fun' },
  { id: 's-star', label: 'Gold Star', emoji: '⭐', bg: 'linear-gradient(135deg,#fde047,#eab308)', color: '#1e293b', category: 'Fun' },
  { id: 's-sparkle', label: 'Magic Day', emoji: '🪄', bg: 'linear-gradient(135deg,#a855f7,#ec4899)', color: '#fff', category: 'Fun' },
];
