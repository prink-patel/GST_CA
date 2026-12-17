import React from 'react'
import {
  DEFAULT_DISPLAY_SETTINGS,
  formatItemDisplayName,
  formatItemDisplayCode,
  normalizeDisplaySettings
} from '../../../../shared/itemDisplayFormatter'

export default function ItemGroupDisplaySettingsPanel({
  value,
  onChange,
  groupName = '',
  parentName = ''
}) {
  const settings = normalizeDisplaySettings(value)

  const update = (field, nextVal) => {
    onChange({ ...settings, [field]: nextVal })
  }

  const effectiveMain = String(parentName || groupName || 'Main Group').trim()
  const effectiveInner = String(groupName || 'Sample Item').trim()
  const skuPrefix = effectiveInner.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8) || 'ITEM'

  const sampleItem = {
    name: `${effectiveInner} MAIN`,
    sku: `${skuPrefix}-MAIN`,
    series: 'MAIN',
    specification: '70X11'
  }
  const previewName = formatItemDisplayName(sampleItem, settings, {
    mainGroupName: effectiveMain,
    innerGroupName: effectiveInner
  })
  const previewCode = formatItemDisplayCode(sampleItem, settings, {
    innerGroupName: effectiveInner
  })

  const appendTemplateToken = (token) => {
    const cur = String(settings.customTemplate || '').trim()
    update('customTemplate', cur ? `${cur} ${token}` : token)
  }

  return (
    <div className="border border-blue-200 bg-blue-50/30 rounded-[4px] p-3 space-y-2.5">
      <div className="flex items-center justify-between border-b border-blue-100 pb-1.5">
        <span className="text-[11px] font-semibold text-[#005fb8] uppercase">
          Item Display &amp; Naming Settings
        </span>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_DISPLAY_SETTINGS })}
          className="text-[10px] text-[#005fb8] hover:underline cursor-pointer"
        >
          Reset Default
        </button>
      </div>

      {/* Format & Character Limit */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[11px] font-medium text-gray-700 mb-0.5">
            Name Format
          </label>
          <select
            value={settings.nameFormat}
            onChange={(e) => update('nameFormat', e.target.value)}
            className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
          >
            <option value="FORMAT_A">Format A (Item + Series)</option>
            <option value="FORMAT_B">Format B (Brand + Item + Series)</option>
            <option value="FORMAT_C">Format C (Item - Series - Section)</option>
            <option value="FORMAT_D">Format D (Series Only)</option>
            <option value="CUSTOM">Custom Name &amp; Toggles</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-gray-700 mb-0.5">
            Max Display Chars
          </label>
          <div className="flex gap-1">
            <select
              value={[0, 20, 30, 50].includes(settings.maxChars) ? settings.maxChars : 'custom'}
              onChange={(e) => {
                const v = e.target.value
                update('maxChars', v === 'custom' ? 25 : Number(v))
              }}
              className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
            >
              <option value={0}>Full Name</option>
              <option value={20}>Max 20 chars</option>
              <option value={30}>Max 30 chars</option>
              <option value={50}>Max 50 chars</option>
              <option value="custom">Custom...</option>
            </select>
            {![0, 20, 30, 50].includes(settings.maxChars) && (
              <input
                type="number"
                min={5}
                max={200}
                value={settings.maxChars}
                onChange={(e) => update('maxChars', Number(e.target.value) || 0)}
                className="w-14 border border-gray-300 rounded-[3px] px-1 py-1 text-xs bg-white text-right"
              />
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-gray-700 mb-0.5">
            Item Code Format
          </label>
          <select
            value={settings.codeFormat}
            onChange={(e) => update('codeFormat', e.target.value)}
            className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
          >
            <option value="SKU_ONLY">SKU Only</option>
            <option value="GROUP_SKU">Group + SKU</option>
            <option value="SERIES_SKU">SKU + Series</option>
          </select>
        </div>
      </div>

      {/* Visibility Checkboxes */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] text-gray-700">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.showMainGroup)}
            onChange={(e) => update('showMainGroup', e.target.checked)}
          />
          Show Main Group
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.showInnerGroup)}
            onChange={(e) => update('showInnerGroup', e.target.checked)}
          />
          Show Inner Group
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.showSeries)}
            onChange={(e) => update('showSeries', e.target.checked)}
          />
          Show Series
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.showSection)}
            onChange={(e) => update('showSection', e.target.checked)}
          />
          Show Section/Size
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer col-span-2">
          <input
            type="checkbox"
            checked={Boolean(settings.showGroupInDropdown)}
            onChange={(e) => update('showGroupInDropdown', e.target.checked)}
          />
          Show Group Names in Item Dropdowns
        </label>
      </div>

      {/* Dynamic Custom Name Adder */}
      {settings.nameFormat === 'CUSTOM' && (
        <div className="bg-white/90 border border-blue-200 rounded-[3px] p-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#005fb8] uppercase">
              Custom Name Adder (Dynamic Prefix / Suffix / Template)
            </span>
            {settings.customTemplate && (
              <button
                type="button"
                onClick={() => update('customTemplate', '')}
                className="text-[10px] text-red-600 hover:underline cursor-pointer"
              >
                Clear Template
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-gray-600 mb-0.5">Custom Prefix</label>
              <input
                type="text"
                value={settings.customPrefix || ''}
                onChange={(e) => update('customPrefix', e.target.value)}
                placeholder="e.g. AL / OEM / Brand"
                className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-600 mb-0.5">Separator</label>
              <select
                value={settings.customSeparator ?? ' '}
                onChange={(e) => update('customSeparator', e.target.value)}
                className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
              >
                <option value=" ">Space ( )</option>
                <option value=" - ">Dash ( - )</option>
                <option value=" / ">Slash ( / )</option>
                <option value=" | ">Pipe ( | )</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-600 mb-0.5">Custom Suffix</label>
              <input
                type="text"
                value={settings.customSuffix || ''}
                onChange={(e) => update('customSuffix', e.target.value)}
                placeholder="e.g. STD / HD"
                className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-medium text-gray-600 mb-0.5">
              Custom Template (optional — click tokens below to build order)
            </label>
            <input
              type="text"
              value={settings.customTemplate || ''}
              onChange={(e) => update('customTemplate', e.target.value)}
              placeholder="e.g. {PREFIX} {INNER} - {SERIES} ({SECTION})"
              className="w-full border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white font-mono"
            />
            <div className="flex flex-wrap gap-1 mt-1">
              {['{PREFIX}', '{MAIN}', '{INNER}', '{ITEM}', '{SERIES}', '{SECTION}', '{SUFFIX}'].map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => appendTemplateToken(tok)}
                  className="px-1.5 py-0.5 text-[10px] font-mono bg-blue-50 text-[#005fb8] border border-blue-200 rounded hover:bg-blue-100 cursor-pointer"
                >
                  +{tok}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Preview */}
      <div className="bg-white border border-blue-200 rounded-[3px] px-2.5 py-1.5 flex items-center justify-between text-xs">
        <div>
          <span className="text-[10px] text-gray-500 uppercase mr-1.5">Live Preview:</span>
          <strong className="text-gray-900">{previewName}</strong>
        </div>
        <span className="text-[11px] font-mono text-gray-600">{previewCode}</span>
      </div>
    </div>
  )
}
