export interface FontPairing {
  id: string;
  headingFont: string;
  bodyFont: string;
}

export const FONT_PAIRINGS: FontPairing[] = [
  { id: 'inter-inter', headingFont: 'Inter', bodyFont: 'Inter' },
  {
    id: 'playfair-source-sans',
    headingFont: 'Playfair Display',
    bodyFont: 'Source Sans 3',
  },
  { id: 'poppins-inter', headingFont: 'Poppins', bodyFont: 'Inter' },
  { id: 'merriweather-lato', headingFont: 'Merriweather', bodyFont: 'Lato' },
  {
    id: 'montserrat-nunito',
    headingFont: 'Montserrat',
    bodyFont: 'Nunito Sans',
  },
  {
    id: 'dm-serif-work-sans',
    headingFont: 'DM Serif Display',
    bodyFont: 'Work Sans',
  },
];

export const DEFAULT_FONT_PAIRING_ID = 'inter-inter';
