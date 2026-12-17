export const DEFAULT_DISPLAY_SETTINGS = {
  showMainGroup: false,
  showInnerGroup: true,
  showSeries: true,
  showSection: false,
  nameFormat: 'FORMAT_A', // FORMAT_A | FORMAT_B | FORMAT_C | FORMAT_D | CUSTOM
  maxChars: 0, // 0 = full name; or 20, 30, 50, custom
  codeFormat: 'SKU_ONLY', // SKU_ONLY | GROUP_SKU | SERIES_SKU
  showGroupInDropdown: true,
  customPrefix: '',
  customSuffix: '',
  customSeparator: ' ',
  customTemplate: ''
}

export function normalizeDisplaySettings(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_DISPLAY_SETTINGS }
  return {
    ...DEFAULT_DISPLAY_SETTINGS,
    ...raw,
    maxChars: Number(raw.maxChars) > 0 ? Number(raw.maxChars) : 0
  }
}

export function truncateDisplayText(text, maxChars) {
  const str = String(text || '').trim()
  const limit = Number(maxChars) || 0
  if (limit <= 0 || str.length <= limit) return str
  if (limit <= 3) return str.slice(0, limit)
  return `${str.slice(0, limit - 3).trimEnd()}...`
}

/**
 * Dynamically formats an item's display name from Item Group displaySettings
 * without ever modifying the actual stored item.name.
 */
export function formatItemDisplayName(item = {}, rawSettings = null, context = {}) {
  const s = normalizeDisplaySettings(rawSettings || item.group?.displaySettings || item.innerGroup?.displaySettings || item.mainGroup?.displaySettings)

  const mainGroupName = String(
    context.mainGroupName ?? item.mainGroup?.name ?? item.group?.parent?.name ?? ''
  ).trim()
  const innerGroupName = String(
    context.innerGroupName ?? item.innerGroup?.name ?? item.group?.name ?? ''
  ).trim()
  const series = String(context.series ?? item.series ?? '').trim()
  const section = String(context.section ?? item.specification ?? '').trim()
  const rawName = String(item.name || '').trim()

  let formatted = rawName

  if (s.nameFormat === 'FORMAT_A') {
    // e.g. FRONT SE/1109 MAIN
    if (innerGroupName && series) {
      formatted = `${innerGroupName} ${series}`
    } else {
      formatted = rawName
    }
  } else if (s.nameFormat === 'FORMAT_B') {
    // e.g. TATA FRONT SE/1109 MAIN (short main brand + inner + series)
    const shortMain = mainGroupName.split(/\s*[–—-]\s*/)[0].trim()
    const core = innerGroupName && series ? `${innerGroupName} ${series}` : rawName
    formatted = [shortMain, core].filter(Boolean).join(' ')
  } else if (s.nameFormat === 'FORMAT_C') {
    // e.g. FRONT SE/1109 - MAIN - 70X11
    const parts = [innerGroupName || rawName, series, section].filter(Boolean)
    formatted = parts.join(' - ')
  } else if (s.nameFormat === 'FORMAT_D') {
    // Series only
    formatted = series || rawName
  } else {
    // CUSTOM toggles + dynamic custom name adder (prefix / suffix / template / separator)
    const customTemplate = String(s.customTemplate || '').trim()
    const customPrefix = String(s.customPrefix || '').trim()
    const customSuffix = String(s.customSuffix || '').trim()
    const sep = s.customSeparator !== undefined ? String(s.customSeparator) : ' '

    if (customTemplate) {
      formatted = customTemplate
        .replace(/\{PREFIX\}/gi, customPrefix)
        .replace(/\{MAIN\}/gi, s.showMainGroup ? mainGroupName : '')
        .replace(/\{INNER\}/gi, s.showInnerGroup ? innerGroupName : '')
        .replace(/\{ITEM\}/gi, rawName)
        .replace(/\{SERIES\}/gi, s.showSeries ? series : '')
        .replace(/\{SECTION\}/gi, s.showSection ? section : '')
        .replace(/\{SUFFIX\}/gi, customSuffix)
        .replace(/\s+/g, ' ')
        .replace(/^[\s\-\/|]+|[\s\-\/|]+$/g, '')
        .trim()
    } else {
      const parts = []
      if (customPrefix) parts.push(customPrefix)
      if (s.showMainGroup && mainGroupName) parts.push(mainGroupName)
      if (s.showInnerGroup && innerGroupName && innerGroupName !== mainGroupName) parts.push(innerGroupName)
      if (!s.showInnerGroup && !s.showMainGroup && rawName) parts.push(rawName)
      if (s.showSeries && series) parts.push(series)
      if (s.showSection && section) parts.push(section)
      if (customSuffix) parts.push(customSuffix)
      formatted = parts.length > 0 ? parts.join(sep) : rawName
    }
  }

  return truncateDisplayText(formatted || rawName, s.maxChars)
}

export function formatItemDisplayCode(item = {}, rawSettings = null, context = {}) {
  const s = normalizeDisplaySettings(rawSettings || item.group?.displaySettings)
  const sku = String(item.sku || item.baseSku || '').trim()
  const series = String(context.series ?? item.series ?? '').trim()
  const inner = String(context.innerGroupName ?? item.innerGroup?.name ?? item.group?.name ?? '').trim()

  if (s.codeFormat === 'SERIES_SKU' && series) {
    if (!sku) return series
    return sku.toUpperCase().endsWith(`-${series.toUpperCase()}`) ? sku : `${sku}-${series}`
  }
  if (s.codeFormat === 'GROUP_SKU' && inner) {
    const prefix = inner.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6)
    return sku ? `${prefix}-${sku}` : prefix
  }
  return sku
}
