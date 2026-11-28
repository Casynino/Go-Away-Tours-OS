import { Caveat, DM_Serif_Display, Hanken_Grotesk } from 'next/font/google';

// Display serif echoes the "GoAway" wordmark; the script face echoes the logo tagline.
export const display = DM_Serif_Display({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });
export const sans = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
export const script = Caveat({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-script', display: 'swap' });

export const fontVariables = `${display.variable} ${sans.variable} ${script.variable}`;
