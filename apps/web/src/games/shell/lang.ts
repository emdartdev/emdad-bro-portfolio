import { save, set, useRoom } from '../../lib/store.ts';

export type Lang = 'en' | 'bn';
/** The words around every game, in both languages. */
const words = {
  start: ['Start', 'শুরু'], back: ['Back to Arcade', 'আর্কেডে ফিরে যাও'], saved: ['Your progress is saved in this browser.', 'তোমার খেলা এই ব্রাউজারে সেভ থাকে।'], voices: ['Voices: ElevenLabs.', 'কণ্ঠ: ElevenLabs।'], loading: ['Loading...', 'আসছে...'],
  paused: ['Paused', 'থেমে আছে'], resume: ['Resume', 'আবার খেলো'], controls: ['Controls', 'কোন বোতামে কী'], guide: ['Guide', 'গাইড'], quit: ['Quit game', 'খেলা ছাড়ো'], menu: ['Menu', 'মেনু'], backOne: ['Back', 'পেছনে'], next: ['Next', 'পরেরটা'],
  story: ['Story', 'গল্প'], goal: ['Your goal', 'তোমার কাজ'], play: ['How to play', 'কীভাবে খেলবে'], tips: ['Good to know', 'কাজের কথা'], where: ['Where to play', 'কোথায় খেলবে'], computer: ['On the computer', 'কম্পিউটারে'], full: ['Full screen', 'পুরো পর্দায়'], toComputer: ['Play on the computer', 'কম্পিউটারে খেলো'],
  soon: ['Coming soon.', 'শিগগিরই আসছে।'], none: ['Game not found', 'গেমটা পাওয়া গেল না'], noneText: ['This cartridge does not exist.', 'এই নামে কোনো কার্টিজ নেই।'], error: ['The game did not load', 'গেমটা খোলা গেল না'], errorText: ['Check your connection, then try again.', 'ইন্টারনেট দেখে আবার চেষ্টা করো।'], again: ['Try again', 'আবার চেষ্টা'],
  muted: ['Sound is off', 'শব্দ বন্ধ আছে'], off: ['Off during games', 'গেমে গান বন্ধ'], ready: ['Ready', 'তৈরি'], nextSong: ['Next song', 'পরের গান'], musicOff: ['Music off', 'গান বন্ধ'], musicOn: ['Music on', 'গান চালু'], loud: ['Song volume', 'গানের ভলিউম'],
} as const satisfies Record<string, readonly [string, string]>;
export type Word = keyof typeof words;
export const say = (lang: Lang, w: Word) => words[w][lang === 'bn' ? 1 : 0];
export const useWords = () => { const lang = useRoom((s) => s.lang); return { lang, w: (k: Word) => say(lang, k), pick: (t: readonly [string, string]) => t[lang === 'bn' ? 1 : 0] }; };
/** For the few places outside `Base` that need words in the chosen language. */
export const tr = (en: string, bn: string) => (useRoom.getState().lang === 'bn' ? bn : en);
export const setLang = (lang: Lang) => { save('room:gamelang', lang); set({ lang }); };
