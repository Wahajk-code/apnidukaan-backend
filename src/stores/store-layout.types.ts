export type SectionType = 'hero' | 'productGrid' | 'about' | 'footer';

export interface HeroSectionProps {
  imageUrl?: string;
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface ProductGridSectionProps {
  heading?: string;
}

export interface AboutSectionProps {
  heading?: string;
  body?: string;
  imageUrl?: string;
}

export interface FooterSectionProps {
  links?: { label: string; href: string }[];
  contactEmail?: string;
  contactPhone?: string;
  copyrightText?: string;
}

export interface StoreSection<TProps = Record<string, unknown>> {
  type: SectionType;
  visible: boolean;
  props: TProps;
}

export interface StoreLayoutConfig {
  sections: [
    StoreSection<HeroSectionProps>,
    StoreSection<ProductGridSectionProps>,
    StoreSection<AboutSectionProps>,
    StoreSection<FooterSectionProps>,
  ];
}

export interface StoreThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  fontPairingId: string;
  logoUrl?: string;
}

export const DEFAULT_LAYOUT_CONFIG: StoreLayoutConfig = {
  sections: [
    {
      type: 'hero',
      visible: true,
      props: {
        heading: 'Welcome to our store',
        subheading: '',
        ctaLabel: 'Shop now',
        ctaHref: '#products',
      },
    },
    { type: 'productGrid', visible: true, props: { heading: 'Our products' } },
    { type: 'about', visible: true, props: { heading: 'About us', body: '' } },
    { type: 'footer', visible: true, props: { links: [], copyrightText: '' } },
  ],
};

export const DEFAULT_THEME_CONFIG: StoreThemeConfig = {
  primaryColor: '#111827',
  secondaryColor: '#6366F1',
  fontPairingId: 'inter-inter',
};
