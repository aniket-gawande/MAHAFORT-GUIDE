import { Font } from '@react-pdf/renderer';

const fontPath = name => new URL((process.env.PUBLIC_URL || '') + '/fonts/' + name, window.location.origin).href;
Font.register({ family: 'Expedition Sans', fonts: [
  { src: fontPath('NotoSans-Regular.ttf'), fontWeight: 400 },
  { src: fontPath('NotoSans-Bold.ttf'), fontWeight: 700 },
] });
Font.register({ family: 'Expedition Serif', src: fontPath('PlayfairDisplay-Bold.ttf') });
Font.register({ family: 'Expedition Marathi', src: fontPath('NotoSansDevanagari-Regular.ttf') });

export async function loadExpeditionFonts(includeMarathi) {
  const fonts = [
    { fontFamily: 'Expedition Sans', fontWeight: 400 },
    { fontFamily: 'Expedition Sans', fontWeight: 700 },
    { fontFamily: 'Expedition Serif' },
  ];
  if (includeMarathi) fonts.push({ fontFamily: 'Expedition Marathi' });
  try {
    await Promise.all(fonts.map(font => Font.load(font)));
  } catch (cause) {
    const error = new Error('The dossier fonts could not load. Reconnect, refresh the app, and try again.', { cause });
    error.code = 'DOSSIER_FONTS';
    throw error;
  }
}

export const themes = {
  obsidian: { canvas: '#0B0D0A', card: '#141712', border: '#383A30', soft: '#231C12', ink: '#F3EFE6', muted: '#B1ADA1', gold: '#F2AD55', green: '#82B78D', red: '#F18076' },
  parchment: { canvas: '#F7F4EC', card: '#FFFFFF', border: '#DDD5C5', soft: '#F3E8D6', ink: '#1D1C18', muted: '#5F5B51', gold: '#895008', green: '#2F6F42', red: '#9E1C1C' },
};
