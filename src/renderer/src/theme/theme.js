const light = {
  colors: {
    primary: '#005fb8',
    primaryHover: '#004a91',
    primaryLight: '#e0effc',
    primaryContrastText: '#ffffff',

    bg: '#f3f4f6',
    paper: '#ffffff',
    sidebar: '#fafafa',

    border: '#e5e7eb',
    borderMedium: '#d1d5db',
    borderStrong: '#d1d1d1',
    borderLight: '#eeeeee',

    text: '#1f2937',
    textSecondary: '#374151',
    textTertiary: '#6b7280',
    textMuted: '#9ca3af',
    textDisabled: '#888888',

    statusActiveBg: '#dcfce7',
    statusActiveText: '#166534',
    statusActiveBorder: '#bbf7d0',

    statusErrorBg: '#fee2e2',
    statusErrorText: '#dc2626',
    statusErrorBorder: '#fecaca',

    statusDeletedText: '#991b1b',

    warningBg: '#fff7ed',
    warningText: '#c2410c',

    successBg: '#f0fdf4',
    successText: '#16a34a',

    dangerBg: '#fef2f2',
    dangerText: '#dc2626',
    dangerHover: '#b91c1c',

    tableHeaderBg: '#f0f0f0',
    tableRowHover: '#f2f7fd',
    tableRowHoverLight: 'rgba(239, 246, 255, 0.5)',

    drawerBg: '#fafafa',
    drawerShadow: '-2px 0 12px rgba(0,0,0,0.08)',

    inputBorder: '#cccccc',
    inputFocusBorder: '#005fb8',
    inputFocusRing: 'rgba(0,95,184,0.2)',
    inputDisabledBg: '#f5f5f5',

    overlayBg: 'rgba(0,0,0,0.5)',
  },
  fonts: {
    sans: [
      'system-ui',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ],
  },
}

const dark = {
  colors: {
    primary: '#4da6ff',
    primaryHover: '#3b8ed6',
    primaryLight: '#1a3a5c',
    primaryContrastText: '#ffffff',

    bg: '#111827',
    paper: '#1f2937',
    sidebar: '#1a1a2e',

    border: '#374151',
    borderMedium: '#4b5563',
    borderStrong: '#6b7280',
    borderLight: '#374151',

    text: '#f9fafb',
    textSecondary: '#e5e7eb',
    textTertiary: '#9ca3af',
    textMuted: '#6b7280',
    textDisabled: '#4b5563',

    statusActiveBg: '#064e3b',
    statusActiveText: '#6ee7b7',
    statusActiveBorder: '#065f46',

    statusErrorBg: '#7f1d1d',
    statusErrorText: '#fca5a5',
    statusErrorBorder: '#991b1b',

    statusDeletedText: '#fca5a5',

    warningBg: '#451a03',
    warningText: '#fed7aa',

    successBg: '#064e3b',
    successText: '#6ee7b7',

    dangerBg: '#7f1d1d',
    dangerText: '#fca5a5',
    dangerHover: '#ef4444',

    tableHeaderBg: '#1f2937',
    tableRowHover: '#1e3a5f',
    tableRowHoverLight: 'rgba(30, 58, 95, 0.5)',

    drawerBg: '#1a1a2e',
    drawerShadow: '-2px 0 12px rgba(0,0,0,0.3)',

    inputBorder: '#4b5563',
    inputFocusBorder: '#4da6ff',
    inputFocusRing: 'rgba(77,166,255,0.2)',
    inputDisabledBg: '#374151',

    overlayBg: 'rgba(0,0,0,0.7)',
  },
  fonts: {
    sans: light.fonts.sans,
  },
}

const theme = { light, dark }

export default theme
