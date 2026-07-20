export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 20,
  full: 999,
} as const;

export const FONT = {
  xs: 10,
  sm: 11,
  md: 13,
  base: 14,
  lg: 15,
  xl: 17,
  xxl: 20,
  hero: 24,
  display: 26,
} as const;

export const SHADOW = {
  sm: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;

export const LAYOUT = {
  maxContentWidth: 600,
  maxAdminWidth: 900,
  headerHeight: 52,
  tabBarHeight: 64,
  cardPadding: 16,
} as const;

export const ANIM = {
  fast: 200,
  normal: 350,
  slow: 500,
} as const;
