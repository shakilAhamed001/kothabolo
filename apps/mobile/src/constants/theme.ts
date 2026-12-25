/** KothaBolo design system: the same colours as apps/web/src/app/globals.css. */
export const colors = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#EFF4FF',
  secondary: '#7C3AED',
  secondarySoft: '#F5F0FF',
  page: '#F8FAFC',
  card: '#FFFFFF',
  ink: '#172554',
  inkSoft: '#51597A',
  muted: '#64748B',
  line: '#E2E8F0',
  field: '#94A3B8',
  onInk: '#DBEAFE',
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
} as const;

export const fonts = {
  regular: 'AnekBangla_400Regular',
  semibold: 'AnekBangla_600SemiBold',
  bold: 'AnekBangla_700Bold',
} as const;

export const shadow = { boxShadow: '0 12px 32px rgba(37, 99, 235, 0.1)' } as const;

export const card = { gap: 10, padding: 20, borderRadius: 24, backgroundColor: colors.card, ...shadow } as const;
