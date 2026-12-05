import { getColors } from './ThemeContext';

export function getTeacherColors(isDark: boolean) {
  const base = getColors(isDark);

  if (isDark) {
    return {
      ...base,
      bg: '#000000',
      headerBg: '#000000',
      headerBorder: '#1F1F24',
      cardBg: '#0C0C0E',
      cardBorder: '#1F1F24',
      surfaceSoft: '#141417',
      surfaceSoftBorder: '#27272A',
      navBg: '#0C0C0E',
      navBorder: '#1F1F24',

      textPrimary: '#FFFFFF',
      textSecondary: '#A1A1AA',
      textMuted: '#71717A',

      // Emerald Faculty Accent (solid fills stay deep; text/icons stay crisp)
      brandSolid: '#059669',
      brandHeroBg: '#064E3B',
      brandHeroAccent: '#047857',
      brandText: '#34D399',
      brandMint: '#6EE7B7',
      brandSoftBg: '#071A12',
      brandSoftBorder: '#065F46',
      brandAvatarBg: '#065F46',
      brandAvatarText: '#ECFDF5',

      // Indigo Secondary Accent
      indigoSolid: '#4F46E5',
      indigoText: '#818CF8',
      indigoSoftBg: '#161433',
      indigoSoftBorder: '#312E81',

      // Danger & Warning (opaque fills so Android never bleeds shadow)
      dangerSolid: '#DC2626',
      dangerText: '#F87171',
      dangerSoftBg: '#1C0A0D',
      dangerSoftBorder: '#7F1D1D',
      warningSolid: '#D97706',
      warningText: '#FBBF24',
      warningSoftBg: '#1F1607',

      modalBg: '#0E0E11',
      overlay: 'rgba(0, 0, 0, 0.82)',
      inputBg: '#141417',
      inputBorder: '#27272A',
    };
  }

  return {
    ...base,
    bg: '#F8F9FF',
    headerBg: '#F8F9FF',
    headerBorder: 'rgba(226, 232, 240, 0.7)',
    cardBg: '#FFFFFF',
    cardBorder: 'rgba(188, 202, 192, 0.45)',
    surfaceSoft: '#EFF4FF',
    surfaceSoftBorder: 'rgba(188, 202, 192, 0.4)',
    navBg: 'rgba(255, 255, 255, 0.96)',
    navBorder: 'rgba(226, 232, 240, 0.8)',

    textPrimary: '#0B1C30',
    textSecondary: '#3D4A42',
    textMuted: '#6D7A72',

    brandSolid: '#006947',
    brandHeroBg: '#006947',
    brandHeroAccent: '#00855B',
    brandText: '#006947',
    brandMint: '#82F9C1',
    brandSoftBg: '#E5EEFF',
    brandSoftBorder: 'rgba(0, 105, 71, 0.3)',
    brandAvatarBg: '#82F9C1',
    brandAvatarText: '#002113',

    indigoSolid: '#4B41E1',
    indigoText: '#4B41E1',
    indigoSoftBg: '#E2DFFF',
    indigoSoftBorder: 'rgba(75, 65, 225, 0.25)',

    dangerSolid: '#BA1A1A',
    dangerText: '#BA1A1A',
    dangerSoftBg: '#FFDAD6',
    dangerSoftBorder: 'rgba(186, 26, 26, 0.22)',
    warningSolid: '#F59E0B',
    warningText: '#B45309',
    warningSoftBg: '#FEF3C7',

    modalBg: '#FFFFFF',
    overlay: 'rgba(11, 28, 48, 0.5)',
    inputBg: '#EFF4FF',
    inputBorder: '#BCCAC0',
  };
}