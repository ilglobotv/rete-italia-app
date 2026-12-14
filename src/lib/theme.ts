import { BRAND } from './config';

export const palettes = {
  dark: { bg: '#0c0b0d', panel: '#18161a', panel2: '#221f25', line: '#2e2a32', text: '#f4f1ee', muted: '#a39ca6', nav: '#000000' },
  light: { bg: '#f6f3ef', panel: '#ffffff', panel2: '#ece7e2', line: '#dcd4ce', text: '#1b181a', muted: '#625a66', nav: '#ffffff' },
};
export type Palette = (typeof palettes)['dark'] & typeof BRAND;
export const makeTheme = (mode: 'dark' | 'light'): Palette => ({ ...palettes[mode], ...BRAND });
