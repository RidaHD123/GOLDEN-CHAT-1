
export enum Language {
  EN = 'en',
  FR = 'fr',
  AR = 'ar'
}

export enum ThemeMode {
  DARK_GOLD = 'dark-gold', // Black & Gold
  LIGHT_GOLD = 'light-gold' // White & Gold
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  isMe: boolean;
}

export interface Chat {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
  online: boolean;
  messages: Message[];
}

export interface Dictionary {
  chats: string;
  status: string;
  calls: string;
  settings: string;
  profile: string;
  typeMessage: string;
  online: string;
  lastSeen: string;
  theme: string;
  language: string;
  search: string;
  logout: string;
  editProfile: string;
  about: string;
  help: string;
  privacy: string;
  notification: string;
  storage: string;
  background: string;
  changePhoto: string;
  // Settings Keys
  lastSeenShow: string;
  readReceipts: string;
  groups: string;
  blocked: string;
  appLock: string;
  vibrate: string;
  highPriority: string;
  manageStorage: string;
  networkUsage: string;
  mediaAutoDownload: string;
  photoQuality: string;
  wallpaperDimming: string;
  save: string;
  // Updates & Calls specific
  statusPrivacy: string;
  mutedUpdates: string;
  statusArchive: string;
  silenceUnknown: string;
  callDataSavings: string;
  quickReplies: string;
  callHistory: string;
  clearCallLog: string;
}
