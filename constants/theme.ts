/**
 * Cinebook design tokens.
 *
 * This file is the single source of truth for every design value in the app.
 * Screens and components must read from here — no hardcoded colors, spacing or
 * type sizes anywhere else.
 */

import type { TextStyle } from 'react-native';

/** A `#rrggbb` color as `rgba(…)`, for gradients that fade it out. */
function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Tailwind Zinc — the neutral ramp both palettes are built from. */
export const zinc = {
  50: '#fafafa',
  100: '#f4f4f5',
  200: '#e4e4e7',
  300: '#d4d4d8',
  400: '#a1a1aa',
  500: '#71717a',
  600: '#52525b',
  700: '#3f3f46',
  800: '#27272a',
  900: '#18181b',
  950: '#09090b',
} as const;

type Brand = Readonly<
  Record<'accent' | 'accentPressed' | 'onAccent', string | undefined>
>;

/**
 * The single brand accent, identical in light and dark mode. Not chosen yet, so
 * all three are blank and anything that uses them falls back to neutrals.
 * Branding the app means filling in these three values and nothing else.
 */
export const brand: Brand = {
  accent: undefined,
  accentPressed: undefined, // a darker accent, for pressed buttons
  onAccent: undefined, // text and icons on top of the accent
};

const light = {
  background: zinc[50],
  surface: '#ffffff',
  text: zinc[900],
  textMuted: zinc[500],
  textSubtle: zinc[400], // one step softer than textMuted, e.g. inactive tabs
  border: zinc[200],
  borderStrong: zinc[300],
  field: zinc[200], // text field fill: fields have no border
  fieldPlaceholder: zinc[500], // placeholder text and icon in a field
  fieldButton: zinc[300], // buttons inside a field, e.g. clear
  poster: zinc[200], // behind a poster as it loads, or when there isn't one
  danger: '#dc2626', // destructive actions, e.g. Delete account, and a taken username's icon
  success: '#15803d', // the icon by a username that's free
  // The iOS splash screen's background, baked into assets/splash-vignette*.png
  // (and the website's): a CSS gradient for `backgroundImage`, a clear middle
  // that darkens toward the edges, like a cinema screen. No screen draws it.
  vignette: `radial-gradient(ellipse at 50% 40%, ${zinc[50]} 40%, ${zinc[300]})`,
  // The landing screen's poster wall fades into the background along its
  // bottom (wallFade) and behind the status bar (wallFadeTop). Gradients for
  // `backgroundImage`, from the background color, fully clear, to solid.
  wallFade: `linear-gradient(to bottom, ${withAlpha(zinc[50], 0)}, ${zinc[50]} 85%)`,
  wallFadeTop: `linear-gradient(to top, ${withAlpha(zinc[50], 0)}, ${zinc[50]} 60%)`,
  ...brand,
} as const;

const dark = {
  background: zinc[950],
  surface: zinc[900],
  text: zinc[50],
  textMuted: zinc[400],
  textSubtle: zinc[500],
  border: zinc[800],
  borderStrong: zinc[700],
  field: zinc[900],
  fieldPlaceholder: zinc[500],
  fieldButton: zinc[800],
  poster: zinc[900],
  danger: '#f87171',
  success: '#4ade80',
  vignette: `radial-gradient(ellipse at 50% 40%, ${zinc[900]} 20%, ${zinc[950]})`,
  wallFade: `linear-gradient(to bottom, ${withAlpha(zinc[950], 0)}, ${zinc[950]} 85%)`,
  wallFadeTop: `linear-gradient(to top, ${withAlpha(zinc[950], 0)}, ${zinc[950]} 60%)`,
  ...brand,
} as const;

export const colors = { light, dark } as const;

/**
 * Sign-in provider buttons. Apple's and Google's branding rules set these
 * colors, not the Cinebook palette, so they live apart from it and are used for
 * nothing else.
 */
export const signInProvider = {
  /** Apple's black button on light backgrounds, its white button on dark. */
  apple: {
    light: { background: '#000000', backgroundPressed: zinc[800], label: '#ffffff' },
    dark: { background: '#ffffff', backgroundPressed: zinc[200], label: '#000000' },
  },
  /** The four colors of Google's "G" mark. */
  google: {
    blue: '#4285f4',
    green: '#34a853',
    yellow: '#fbbc05',
    red: '#ea4335',
  },
} as const;

/**
 * The TMDB logo's gradient, left to right. TMDB's branding sets it, not the
 * Cinebook palette, so use it only for that logo (components/tmdb-logo.tsx).
 */
export const tmdbLogo = {
  start: '#90cea1',
  middle: '#3cbec9',
  end: '#00b3e5',
} as const;

/** The TMDB logo's height in Settings, kept small beside Cinebook's own. */
export const tmdbLogoHeight = 10;

/**
 * A movie's backdrop image and what's drawn on top of it. The same in light and
 * dark mode, since the image is.
 */
export const backdrop = {
  background: zinc[900], // as the image loads, or when there isn't one
  shade: 'rgba(0, 0, 0, 0.6)', // fades into shadeEnd behind the status bar
  shadeEnd: 'rgba(0, 0, 0, 0)',
  button: 'rgba(0, 0, 0, 0.5)',
  buttonPressed: 'rgba(0, 0, 0, 0.7)',
  icon: '#ffffff',
} as const;

export type ColorSchemeName = keyof typeof colors;
export type ThemeColors = (typeof colors)[ColorSchemeName];

/**
 * The status bar's text and icons in each mode: dark on the light background,
 * light on the dark one. Set on every screen as the native stack's
 * `statusBarStyle` (app/_layout.tsx), since left unset, iOS picks from the
 * phone's own setting and ignores the one chosen in Settings.
 */
export const statusBarStyle = {
  light: 'dark',
  dark: 'light',
} as const satisfies Record<ColorSchemeName, 'light' | 'dark'>;

/** A rating from 1 to 10, and its color as [red, green, blue]. */
export type RatingStop = readonly [
  rating: number,
  rgb: readonly [number, number, number],
];

/**
 * Rating colors, red through amber and green to teal. Ratings between two
 * stops blend them (`ratingColor` in lib/rating-scale.ts). Light mode's are
 * darker, for contrast on a light background. Use them only for ratings, never
 * for buttons or links.
 */
export const ratingRamp: Record<ColorSchemeName, readonly RatingStop[]> = {
  light: [
    [1, [220, 38, 38]],
    [5, [217, 119, 6]],
    [8, [22, 163, 74]],
    [10, [5, 150, 105]],
  ],
  dark: [
    [1, [229, 72, 77]],
    [5, [245, 165, 36]],
    [8, [70, 193, 126]],
    [10, [52, 199, 149]],
  ],
};

/** 4px base scale. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const;

export type Spacing = keyof typeof spacing;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  full: 999,
} as const;

export type Radius = keyof typeof radius;

export const fontSize = {
  '2xs': 10, // tiny labels, e.g. the weekday under a diary date
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 28,
  display: 52,
} as const;

export type FontSize = keyof typeof fontSize;

/** Line heights for paragraphs, named for the font size they pair with. */
export const lineHeight = {
  sm: 20,
  md: 22,
} as const;

/**
 * Figtree, one family per weight (static font files). Pick a weight by family
 * name — never combine these with `fontWeight`, which makes Android fall back
 * to the system font. Every family listed here must be loaded in the root layout.
 */
export const fontFamily = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
} as const satisfies Record<string, TextStyle['fontFamily']>;

export type FontFamily = keyof typeof fontFamily;

/** Tracking values that pair with the sizes above. */
export const letterSpacing = {
  tight: -1.5,
  normal: 0,
  wide: 0.3,
  caps: 1, // uppercase labels, e.g. the diary's month headings
} as const;

/** Heights of the Cinebook wordmark. Its width follows from its shape. */
export const wordmarkHeight = {
  sm: 22, // screen headers
  lg: 33, // the landing screen
} as const;

/** How faded a disabled control is. */
export const disabledOpacity = 0.4;

/** How faded a pressed poster is. */
export const pressedOpacity = 0.7;

/**
 * The height of the Sign in with Apple button, which has to be set. Matches the
 * PrimaryButton above it: its padding plus a line of label text.
 */
export const authButtonHeight = 52;

/** Maximum content width so the layout stays readable on tablets. */
export const maxContentWidth = 420;

/** Movie poster widths. Grids size theirs to fit their columns instead. */
export const posterWidth = {
  xs: 44, // the diary
  sm: 80, // lists
  lg: 84, // the movie screen
} as const;

export type PosterSize = keyof typeof posterWidth;

/** How far each poster in a stack sticks out from behind the one before it. */
export const posterStackOffset = 14;

/** Grids of posters: how many columns, and the gap between posters. */
export const posterGrid = {
  lg: { columns: 3, gap: spacing.sm }, // Search's popular movies
  sm: { columns: 4, gap: spacing.sm }, // the watchlist
} as const;

export type PosterGridSize = keyof typeof posterGrid;

/** Posters are always 2:3. */
export const posterAspectRatio = 2 / 3;

/** How far the movie screen's poster reaches up over the backdrop. */
export const posterOverlap = 42;

/**
 * The landing screen's wall of trending posters: tilted rows that drift
 * sideways, in turn left and right, behind the top of the screen.
 */
export const posterWall = {
  /**
   * It reaches down to the landing screen's wordmark, but never covers less
   * than this much of the screen's height.
   */
  minHeightRatio: 0.3,
  rows: 5,
  /** Posters per row before it repeats. Rows start at different movies. */
  postersPerRow: 10,
  posterWidth: 88,
  gap: spacing.sm,
  tilt: '-8deg',
  /** Milliseconds for a row to drift one poster's width. */
  msPerPoster: 8000,
  /** How long the wall takes to fade in once its posters arrive. */
  fadeInMs: 800,
} as const;

/** How long the splash screen takes to fade into the first screen. */
export const splashFadeMs = 300;

/** How many lines of a movie's description show before "More". */
export const descriptionLines = 3;

/** Backdrops are always 16:9. */
export const backdropAspectRatio = 16 / 9;

/** The rating scrubber: its big number, and the ticks along its ruler. */
export const ratingScrubber = {
  numberSize: 76,
  tickWidth: 3,
  tickHeight: 16,
  tickRadius: 2,
  tickColumnWidth: 20, // each tick and its number
} as const;

/**
 * How the rating scrubber's number pulses at each new rating: up to `scale`
 * over `duration` ms, then springs back. Skipped when reduce motion is on.
 */
export const ratingPulse = {
  scale: 1.03,
  duration: 70,
  damping: 18,
  stiffness: 200,
} as const;

/** A review quoted in Activity: how much shows, and the line down its side. */
export const reviewQuote = {
  maxLines: 4,
  lineWidth: 2,
} as const;

/** The diary's column of day numbers, wide enough for "28". */
export const diaryDayWidth = 28;

/**
 * Multiline fields, such as a log's review or a profile's bio: room for a few
 * lines before they scroll.
 */
export const multilineFieldMinHeight = 96;

/** How many posters the profile's watchlist strip shows before "See all". */
export const watchlistStripLength = 10;

/** Search's "You might like" strips, set between its rows of popular movies. */
export const recommendations = {
  strips: 2,
  /** The most posters in each. */
  stripLength: 10,
  /** Fewer than this wouldn't fill the screen's width, so it's left out. */
  minStripLength: 4,
  /** How many rows of popular movies come before each strip. */
  popularRowsBetween: 2,
} as const;

/** The toast: how long it stays up, and how long it takes to fade. */
export const toast = {
  // Counts from when a modal starts closing over it, which takes about 0.5s.
  visibleMs: 3000,
  fadeMs: 200,
} as const;

/**
 * The tab bar, with the round log button in its middle. The button sits inside
 * the bar, not above it: Android doesn't deliver touches outside a view's parent.
 */
export const tabBar = {
  height: 56, // not counting the bottom safe area
  logButtonSize: 48,
  logSlotWidth: 72, // the log button's space between the tabs
} as const;

/** Lucide icon sizes. */
export const iconSize = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 40,
  '2xl': 64,
} as const;

/**
 * An icon button in a screen title's row, such as Profile's gear: as big as
 * the title's text (fontSize.xl).
 */
export const titleActionIconSize = 28;

/** Lucide stroke widths, on its 24px grid. Icons default to 2. */
export const iconStrokeWidth = {
  thin: 1.5,
} as const;

/**
 * Avatars, which are circles: the circle's diameter, and the size of the
 * initials or icon in it.
 */
export const avatar = {
  // A stack of them. The initials are small enough that the next one never
  // covers them.
  xs: { size: 32, initialsSize: fontSize['2xs'], iconSize: iconSize.sm },
  sm: { size: 44, initialsSize: fontSize.md, iconSize: iconSize.md }, // lists of people
  lg: { size: 72, initialsSize: fontSize.xl, iconSize: iconSize.xl }, // a profile
} as const;

export type AvatarSize = keyof typeof avatar;

/** Overlapping avatars: how far apart, and the gap drawn around each. */
export const avatarStack = {
  offset: 28,
  ringWidth: 2,
} as const;

/**
 * The small Follow button in lists of people. It keeps one width whether it
 * says "Follow" or "Following", so rows don't shift when it's tapped.
 */
export const followButton = {
  minWidth: 104,
} as const;
