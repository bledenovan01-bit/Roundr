// Presentation only: how much room the clock takes on a given screen.
// Never reads or changes time, score, session or storage.
//
// The toolbar owns its own row, independent of the notice above the carousel.
export const CLOCK_TOOLBAR_HEIGHT = 44;
export const MATCH_CAROUSEL_CHROME = CLOCK_TOOLBAR_HEIGHT + 38;
// +8: gap between the view selector and the fullscreen button (portrait).
export const FREE_CAROUSEL_CHROME = CLOCK_TOOLBAR_HEIGHT + 113;
/** Above this text size the card keeps its reference height (labels may wrap). */
export const CLOCK_FILL_MAX_FONT_SCALE = 1.15;

const MATCH_MAX_GROWTH = 160;
const FREE_MAX_GROWTH = 220;
/** Horizontal padding of a clock page (22 on each side). */
const PAGE_PADDING = 44;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const growth = (fill: number | undefined, base: number, max: number) =>
  fill === undefined || !Number.isFinite(fill) ? 0 : clamp(Math.floor(fill - base), 0, max);
/** A dial grows with the card but never wider than its page. */
const dial = (base: number, grow: number, pageWidth: number) =>
  pageWidth > 0 ? Math.max(1, Math.min(base + grow, pageWidth - PAGE_PADDING)) : base;

/** Conservative width for the Manrope tabular figures, plus the small suffix. */
export function giantPortraitSize(time: string, availableWidth: number, maxSize: number) {
  const suffix = /\.\d{2}$/.exec(time)?.[0] ?? "";
  const base = suffix ? time.slice(0, -suffix.length) : time;
  const em = (value: string) => [...value].reduce((total, ch) => total + (ch === ":" || ch === "." ? .36 : .73), 0);
  return Math.max(1, Math.min(maxSize, Math.floor((availableWidth - 8) / Math.max(1, em(base) + .5 * em(suffix)))));
}

export function matchClockLayout({
  landscape,
  screenHeight,
  fill,
  pageWidth = 0,
}: {
  landscape: boolean;
  screenHeight: number;
  /** Height offered to the whole carousel card, when it may grow. */
  fill?: number;
  pageWidth?: number;
}) {
  const baseSlide = landscape ? Math.max(164, Math.min(196, screenHeight - 190)) : screenHeight < 620 ? 180 : screenHeight < 720 ? 212 : 252;
  const baseDial = landscape ? Math.min(180, baseSlide - 24) : screenHeight < 620 ? 142 : screenHeight < 720 ? 166 : 194;
  const baseDigits = landscape ? 64 : screenHeight < 720 ? 48 : 58;
  const baseRingDigits = landscape ? 46 : screenHeight < 620 ? 36 : screenHeight < 720 ? 43 : 50;
  const grow = landscape ? 0 : growth(fill, baseSlide + MATCH_CAROUSEL_CHROME, MATCH_MAX_GROWTH);
  const dialSize = dial(baseDial, grow, pageWidth);
  const scale = dialSize / baseDial;
  return {
    baseSlide,
    grow,
    slideHeight: baseSlide + grow,
    dialSize,
    digitsSize: Math.round(Math.min(80, baseDigits + grow * 0.18)),
    ringDigitsSize: Math.round(baseRingDigits * scale),
    ringLabelScale: Math.min(1.3, scale),
    gap: Math.round((landscape || screenHeight < 620 ? 8 : 14) + grow * 0.06),
  };
}

export function freeClockLayout({
  landscape,
  screenHeight,
  fill,
}: {
  landscape: boolean;
  screenHeight: number;
  fill?: number;
}) {
  const baseClock = landscape ? Math.max(164, Math.min(196, screenHeight - 190)) : screenHeight <= 720 ? 212 : 252;
  const grow = landscape ? 0 : growth(fill, baseClock + FREE_CAROUSEL_CHROME, FREE_MAX_GROWTH);
  return { baseClock, grow, clockHeight: baseClock + grow };
}

/** Sizes of the three free clock faces for a given growth of their card. */
export function freeFaceLayout({
  landscape,
  screenWidth,
  screenHeight,
  grow = 0,
  pageWidth = 0,
}: {
  landscape: boolean;
  screenWidth: number;
  screenHeight: number;
  grow?: number;
  pageWidth?: number;
}) {
  const short = !landscape && screenHeight <= 720;
  const g = landscape ? 0 : Math.max(0, grow);
  const baseDigits = landscape ? 62 : screenWidth <= 340 ? 48 : 58;
  const baseCircular = landscape ? Math.min(174, Math.max(136, screenHeight - 218)) : screenHeight < 620 ? 142 : short ? 166 : 194;
  const baseAnalog = landscape ? Math.min(160, Math.max(130, screenHeight - 230)) : short ? 170 : screenWidth <= 340 ? 174 : 196;
  const circular = dial(baseCircular, g, pageWidth);
  const circularScale = circular / baseCircular;
  return {
    digitsSize: Math.round(Math.min(80, baseDigits + g * 0.16)),
    gap: Math.round(16 + g * 0.06),
    circularSize: circular,
    circularDigitsSize: Math.round((landscape ? 44 : 48) * circularScale),
    circularLabelScale: Math.min(1.3, circularScale),
    analogSize: dial(baseAnalog, g, pageWidth),
  };
}
