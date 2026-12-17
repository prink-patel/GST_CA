import React, { useState, useRef } from 'react'
import { toast } from 'react-toastify'
import {
  INDIAN_STATES,
  SearchableSelect,
  FileBox,
  inputClass,
  selectClass,
  labelClass,
  requiredLabelClass,
  btnClass
} from './CompanyMasterAdd'

const CompanyMasterUpdate = ({
  data,
  onChange,
  onSave,
  onCancel,
  isSaving,
  previews,
  onFileChange,
  onRemoveFile,
  onPreview,
  onToggleStatus
}) => {
  const [errors, setErrors] = useState({
    name: '',
    email: '',
    contact: '',
    gstin: '',
    stateCode: '',
    state: '',
    pincode: '',
    validFrom: '',
    validTo: ''
  })

  const nameRef = useRef(null)
  const emailRef = useRef(null)
  const contactRef = useRef(null)
  const gstinRef = useRef(null)
  const stateCodeRef = useRef(null)
  const pincodeRef = useRef(null)
  const validFromRef = useRef(null)
  const validToRef = useRef(null)

  const isValidDate = (dateString) => {
    if (!dateString) return true
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false
    const [year, month, day] = dateString.split('-').map(Number)
    if (month < 1 || month > 12) return false
    if (day < 1 || day > 31) return false
    if (year < 1000 || year > 9999) return false
    const date = new Date(year, month - 1, day)
    return (
      !isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    )
  }

  const validateField = (field, value, currentData = data) => {
    let error = ''

    switch (field) {
      case 'name':
        if (!value || !value.trim()) error = 'Company Name is required.'
        break

      case 'email':
        if (value && value.trim()) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          if (!emailRegex.test(value)) error = 'Please enter a valid email address.'
        }
        break

      case 'contact':
        if (value && value.trim()) {
          const digitCount = value.replace(/\D/g, '').length
          if (digitCount < 10) error = 'Mobile number must have at least 10 digits.'
        }
        break

      case 'pincode':
        if (value && value.trim()) {
          if (value.length !== 6 || !/^\d{6}$/.test(value)) error = 'Pincode must be exactly 6 digits.'
        }
        break

      case 'gstin':
        // FIX 3: Regular AND Composition both allow GSTIN
        if (currentData.regType === 'Regular') {
          if (!value || !value.trim()) {
            error = 'GSTIN is required for Regular registration.'
          } else {
            const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
            if (!gstinRegex.test(value)) error = 'Please enter a valid GSTIN.'
          }
        } else if (currentData.regType === 'Composition') {
          if (value && value.trim()) {
            const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
            if (!gstinRegex.test(value)) error = 'Please enter a valid GSTIN.'
          }
        }
        break

      case 'stateCode':
        if (
          (currentData.regType === 'Regular' || currentData.regType === 'Composition') &&
          currentData.gstin &&
          currentData.gstin.length >= 2
        ) {
          const gstinStateCode = currentData.gstin.substring(0, 2)
          if (value !== gstinStateCode) error = 'State code does not match GSTIN.'
        }
        break

      // FIX 1: Validate state name vs state code
      case 'state': {
        if (value && value.trim() && currentData.stateCode) {
          const matchedState = INDIAN_STATES.find((s) => s.code === currentData.stateCode)
          if (
            matchedState &&
            matchedState.name.toLowerCase() !== value.trim().toLowerCase()
          ) {
            error = 'State name does not match the selected State Code.'
          }
        }
        break
      }

      case 'validFrom':
        // FIX 4: handled via toast in handleChange
        break

      case 'validTo':
        if (value) {
          const validFromValue = currentData.validFrom
          if (validFromValue && new Date(value) < new Date(validFromValue)) {
            error = 'Valid To must be on or after Valid From.'
          }
        }
        break

      default:
        break
    }

    setErrors((prev) => ({ ...prev, [field]: error }))
    return error
  }

  const handleBlur = (field) => {
    validateField(field, data[field])
  }

  const handleChange = (field, value) => {
    // FIX 4: Instant toast on invalid date
    if ((field === 'validFrom' || field === 'validTo') && value) {
      if (!isValidDate(value)) {
        toast.warn('Please enter a valid date.')
        setErrors((prev) => ({ ...prev, [field]: 'Please enter a valid date.' }))
      } else {
        setErrors((prev) => ({ ...prev, [field]: '' }))
      }
    }

    onChange(field, value)

    // FIX 2: Clear gstin/stateCode/state errors on regType change
    if (field === 'regType') {
      setErrors((prev) => ({ ...prev, gstin: '', stateCode: '', state: '' }))
      return
    }

    if (errors[field]) {
      validateField(field, value)
    }

    if (field === 'validFrom' && data.validTo) {
      setTimeout(() => {
        validateField('validTo', data.validTo)
      }, 0)
    }

    // Re-validate state when stateCode changes & auto fill state name
    if (field === 'stateCode') {
      const matchedState = INDIAN_STATES.find((s) => s.code === value)
      if (matchedState) {
        onChange('state', matchedState.name)
        setErrors((prev) => ({ ...prev, state: '', stateCode: '' }))
      }
    }
  }

  const handleSave = () => {
    const fieldsToValidate = ['name', 'email', 'contact', 'gstin', 'stateCode', 'state', 'pincode', 'validFrom', 'validTo']
    const newErrors = {}
    let hasError = false

    fieldsToValidate.forEach((field) => {
      const error = validateField(field, data[field])
      newErrors[field] = error
      if (error) hasError = true
    })

    setErrors(newErrors)

    if (hasError) {
      const refMap = {
        name: nameRef,
        email: emailRef,
        contact: contactRef,
        gstin: gstinRef,
        stateCode: stateCodeRef,
        pincode: pincodeRef,
        validFrom: validFromRef,
        validTo: validToRef
      }
      for (const field of fieldsToValidate) {
        if (newErrors[field] && refMap[field]?.current) {
          refMap[field].current.focus()
          break
        }
      }
      return
    }

    onSave()
  }

  return (
    <>
      {/* HEADER */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">Edit Company: {data.name}</h2>
        <span
          className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}
        >
          {data.status}
        </span>
      </div>

      {/* BODY */}
      <div className="p-4 flex-1 flex flex-col gap-3 overflow-hidden">
        <div className="grid grid-cols-2 gap-3 flex-1 overflow-hidden">
          {/* LEFT */}
          <div className="flex flex-col gap-3 overflow-y-auto pr-1">
            <div className="bg-white border border-gray-200 rounded-[4px] p-3.5 shadow-sm flex flex-col shrink-0">
              <div className="text-[11px] font-bold text-[#005fb8] uppercase tracking-[0.05em] mb-2 border-b border-gray-200 pb-1">
                Company Details
              </div>
              <div className="flex flex-col gap-2">
                <div>
                  <label className={errors.name ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : requiredLabelClass}>
                    Company Name *
                  </label>
                  <input
                    ref={nameRef}
                    type="text"
                    className={`${inputClass} font-semibold text-[#005fb8] ${errors.name ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                    placeholder="Your Company"
                    value={data.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    onBlur={() => handleBlur('name')}
                    autoFocus
                  />
                  {errors.name && <p className="text-[11px] text-red-500 mt-0.5">{errors.name}</p>}
                </div>
                <div>
                  <label className={labelClass}>Address</label>
                  <textarea
                    className="w-full border border-gray-300 rounded-[3px] px-2 py-1.5 text-[13px] outline-none transition-colors bg-white min-h-[40px] resize-y focus:border-[#005fb8] focus:shadow-[0_0_0_1px_rgba(0,95,184,0.2)] disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                    placeholder="Full registered address"
                    value={data.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                  ></textarea>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={errors.pincode ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      Pincode
                    </label>
                    <input
                      ref={pincodeRef}
                      type="text"
                      className={`${inputClass} ${errors.pincode ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      placeholder="6 digits"
                      maxLength="6"
                      value={data.pincode}
                      onChange={(e) => handleChange('pincode', e.target.value)}
                      onBlur={() => handleBlur('pincode')}
                    />
                    {errors.pincode && <p className="text-[11px] text-red-500 mt-0.5">{errors.pincode}</p>}
                  </div>
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="City name"
                      value={data.city}
                      onChange={(e) => handleChange('city', e.target.value)}
                    />
                  </div>
                  <div>
                    {/* FIX 1: Show error on state name field */}
                    <label className={errors.state ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      State
                    </label>
                    <input
                      type="text"
                      className={`${inputClass} ${errors.state ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      placeholder="State name"
                      value={data.state}
                      onChange={(e) => handleChange('state', e.target.value)}
                      onBlur={() => handleBlur('state')}
                    />
                    {errors.state && <p className="text-[11px] text-red-500 mt-0.5">{errors.state}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={errors.contact ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      Contact / Mobile
                    </label>
                    <input
                      ref={contactRef}
                      type="text"
                      className={`${inputClass} ${errors.contact ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      placeholder="+91 00000 00000"
                      value={data.contact}
                      onChange={(e) => handleChange('contact', e.target.value)}
                      onBlur={() => handleBlur('contact')}
                    />
                    {errors.contact && <p className="text-[11px] text-red-500 mt-0.5">{errors.contact}</p>}
                  </div>
                  <div>
                    <label className={errors.email ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      Email
                    </label>
                    <input
                      ref={emailRef}
                      type="email"
                      className={`${inputClass} ${errors.email ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      placeholder="contact@company.com"
                      value={data.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      onBlur={() => handleBlur('email')}
                    />
                    {errors.email && <p className="text-[11px] text-red-500 mt-0.5">{errors.email}</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-[4px] p-3.5 shadow-sm flex flex-col shrink-0">
              <div className="text-[11px] font-bold text-[#005fb8] uppercase tracking-[0.05em] mb-2 border-b border-gray-200 pb-1">
                GST & Tax Details
              </div>
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Reg. Type</label>
                    <select
                      className={selectClass}
                      value={data.regType}
                      onChange={(e) => handleChange('regType', e.target.value)}
                    >
                      <option value="Regular">Regular</option>
                      <option value="Composition">Composition</option>
                      <option value="Unregistered">Unregistered</option>
                    </select>
                  </div>
                  <div>
                    <label className={errors.gstin ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : (data.regType === 'Regular' ? requiredLabelClass : labelClass)}>
                      GSTIN {data.regType === 'Regular' && '*'}
                    </label>
                    <input
                      ref={gstinRef}
                      type="text"
                      className={`${inputClass} uppercase ${errors.gstin ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      placeholder={data.regType === 'Unregistered' ? 'Not Applicable (Unregistered)' : (data.regType === 'Regular' ? '15 Alphanumeric (Required)' : '15 Alphanumeric (Optional)')}
                      maxLength="15"
                      value={data.gstin}
                      onChange={(e) => handleChange('gstin', e.target.value)}
                      onBlur={() => handleBlur('gstin')}
                      disabled={data.regType === 'Unregistered'}
                    />
                    {errors.gstin && <p className="text-[11px] text-red-500 mt-0.5">{errors.gstin}</p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={errors.stateCode ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      State Code
                    </label>
                    <SearchableSelect
                      options={INDIAN_STATES}
                      value={data.stateCode}
                      onChange={(value) => handleChange('stateCode', value)}
                      placeholder="Search state..."
                      disabled={
                        (data.regType === 'Regular' || data.regType === 'Composition') &&
                        Boolean(data.gstin && data.gstin.length >= 2)
                      }
                      className={inputClass}
                      onBlur={() => handleBlur('stateCode')}
                      hasError={!!errors.stateCode}
                    />
                    {errors.stateCode && <p className="text-[11px] text-red-500 mt-0.5">{errors.stateCode}</p>}
                  </div>
                  <div>
                    <label className={labelClass}>PAN Number</label>
                    <input
                      type="text"
                      className={`${inputClass} uppercase ${Boolean(data.gstin && data.gstin.length >= 12) ? 'bg-gray-50' : ''}`}
                      placeholder={Boolean(data.gstin && data.gstin.length >= 12) ? 'Auto-extracted' : 'Enter 10-char PAN'}
                      maxLength="10"
                      value={data.pan}
                      onChange={(e) => handleChange('pan', e.target.value.toUpperCase())}
                      readOnly={Boolean(data.gstin && data.gstin.length >= 12)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100">
                  <div>
                    <label className={errors.validFrom ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      Valid From
                    </label>
                    <input
                      ref={validFromRef}
                      type="date"
                      className={`${inputClass} text-[13px] ${errors.validFrom ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      value={data.validFrom}
                      onChange={(e) => handleChange('validFrom', e.target.value)}
                    />
                    {errors.validFrom && <p className="text-[11px] text-red-500 mt-0.5">{errors.validFrom}</p>}
                  </div>
                  <div>
                    <label className={errors.validTo ? 'block text-[11px] mb-[3px] font-semibold text-red-500' : labelClass}>
                      Valid To
                    </label>
                    <input
                      ref={validToRef}
                      type="date"
                      className={`${inputClass} text-[13px] ${errors.validTo ? 'border-red-500 focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)]' : ''}`}
                      value={data.validTo}
                      onChange={(e) => handleChange('validTo', e.target.value)}
                    />
                    {errors.validTo && <p className="text-[11px] text-red-500 mt-0.5">{errors.validTo}</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex flex-col gap-3 overflow-hidden">
            <div className="bg-white border border-gray-200 rounded-[4px] p-3.5 shadow-sm flex flex-col flex-1 overflow-hidden">
              <div className="text-[11px] font-bold text-[#005fb8] uppercase tracking-[0.05em] mb-3 border-b border-gray-200 pb-1">
                Media Uploads
              </div>
              <div className="flex flex-col gap-3 overflow-y-auto pr-1 flex-1">
                <div>
                  <div className="text-[11px] font-bold text-[#005fb8] mb-2 flex items-center gap-1">
                    <span className="w-1 h-2.5 bg-[#005fb8] rounded-full"></span>
                    Style 1
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <FileBox field="logoStyle1" label="Company Logo (As a Logo or Header)" colSpan={2} previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                    <FileBox field="stampStyle1" label="Company Stamp" previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                    <FileBox field="signStyle1" label="Authorized Signature" previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                  </div>
                </div>
                <hr className="border-gray-100" />
                <div>
                  <div className="text-[11px] font-bold text-[#005fb8] mb-2 flex items-center gap-1">
                    <span className="w-1 h-2.5 bg-[#005fb8] rounded-full"></span>
                    Style 2
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <FileBox field="logoStyle2" label="Company Logo (As a Logo or Header)" colSpan={2} previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                    <FileBox field="stampStyle2" label="Company Stamp" previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                    <FileBox field="signStyle2" label="Authorized Signature" previews={previews} onFileChange={onFileChange} onRemoveFile={onRemoveFile} onPreview={onPreview} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <div className="flex gap-2">
          <button
            className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save (F2)'}
          </button>
          <button
            className={`${btnClass} bg-white border-gray-300 text-gray-800 hover:bg-gray-100`}
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </button>
        </div>
        <div>
          <button
            className={`${btnClass} bg-white border-gray-300 ${data.status === 'active' ? 'text-red-600 hover:border-red-300 hover:bg-red-50' : 'text-green-600 hover:border-green-300 hover:bg-green-50'}`}
            onClick={onToggleStatus}
          >
            {data.status === 'active' ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                Disable
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Activate
              </>
            )}
          </button>
        </div>
      </div>
    </>
  )
}

export default CompanyMasterUpdate