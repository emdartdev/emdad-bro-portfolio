/** Every name on the site. Nothing else may hard-code these. */
export const site = {
  owner: {
    name: 'Emdad Hossain',
    handle: '@emdart.dev',
    role: 'Creative Technologist & Forward Deployed Engineer',
    roleShort: 'Creative Technologist',
  },
  os: { name: 'Emdad OS' },
  room: { title: "EMDAD'S ROOM", place: 'Dhaka, Bangladesh', date: '12 July 2002', pc: 'EMDAD 486' },
  radio: { name: 'Emdad FM', credit: 'AI-assisted music by Emdad Hossain' },
  replyTime: 'within 2 working days',
} as const;

export const topics = [
  'Website or app',
  'Software',
  'Design or video',
  'AI automation',
  'Courses',
  'Travel agency software',
  'Something else',
] as const;

export const languages = ['Bangla', 'English', 'Hindi', 'Punjabi', 'Urdu', 'Spanish', 'Turkish', 'Mixed', 'Instrumental', 'Other'] as const;
/** Languages with their own Emdad FM station. Every other song plays on World. */
export const stationLanguages: readonly string[] = ['Bangla', 'English', 'Hindi'];

export const linkKinds = {
  visit: 'Visit',
  play_store: 'Install: Android',
  app_store: 'Install: iPhone',
  windows: 'Install: Windows',
  macos: 'Install: macOS',
  linux: 'Install: Linux',
  chrome: 'Install: Chrome',
  watch: 'Watch',
} as const;

export const frameSlots = ['polaroid', 'hanging', 'wall_1', 'wall_2', 'wall_3', 'wall_4'] as const;
