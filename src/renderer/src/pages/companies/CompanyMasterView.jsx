import React from 'react'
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

const CompanyMasterView = ({ data, onCancel, previews, onPreview }) => {
  const isDisabled = true

  return (
    <>
      {/* HEADER */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">View Company: {data.name}</h2>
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
                  <label className={requiredLabelClass}>Company Name</label>
                  <input
                    type="text"
                    className={`${inputClass} font-semibold text-[#005fb8]`}
                    value={data.name}
                    disabled={isDisabled}
                    readOnly
                  />
                </div>
                <div>
                  <label className={labelClass}>Address</label>
                  <textarea
                    className="w-full border border-gray-300 rounded-[3px] px-2 py-1.5 text-[13px] outline-none transition-colors bg-white min-h-[40px] resize-y disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                    value={data.address}
                    disabled={isDisabled}
                    readOnly
                  ></textarea>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={labelClass}>Pincode</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={data.pincode}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={data.city}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className={labelClass}>State</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={data.state}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Contact / Mobile</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={data.contact}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Email</label>
                    <input
                      type="email"
                      className={inputClass}
                      value={data.email}
                      disabled={isDisabled}
                      readOnly
                    />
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
                    <select className={selectClass} value={data.regType} disabled={isDisabled}>
                      <option value="Regular">Regular</option>
                      <option value="Composition">Composition</option>
                      <option value="Unregistered">Unregistered</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>GSTIN</label>
                    <input
                      type="text"
                      className={`${inputClass} uppercase`}
                      value={data.gstin}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>State Code</label>
                    <SearchableSelect
                      options={INDIAN_STATES}
                      value={data.stateCode}
                      onChange={() => {}}
                      placeholder="Search state..."
                      disabled={isDisabled}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>PAN Number</label>
                    <input
                      type="text"
                      className={`${inputClass} uppercase bg-gray-50`}
                      value={data.pan}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100">
                  <div>
                    <label className={labelClass}>Valid From</label>
                    <input
                      type="date"
                      className={`${inputClass} text-[13px]`}
                      value={data.validFrom}
                      disabled={isDisabled}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Valid To</label>
                    <input
                      type="date"
                      className={`${inputClass} text-[13px]`}
                      value={data.validTo}
                      disabled={isDisabled}
                      readOnly
                    />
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
                    <FileBox
                      field="logoStyle1"
                      label="Company Logo (As a Logo or Header)"
                      colSpan={2}
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
                    <FileBox
                      field="stampStyle1"
                      label="Company Stamp"
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
                    <FileBox
                      field="signStyle1"
                      label="Authorized Signature"
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
                  </div>
                </div>
                <hr className="border-gray-100" />
                <div>
                  <div className="text-[11px] font-bold text-[#005fb8] mb-2 flex items-center gap-1">
                    <span className="w-1 h-2.5 bg-[#005fb8] rounded-full"></span>
                    Style 2
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <FileBox
                      field="logoStyle2"
                      label="Company Logo (As a Logo or Header)"
                      colSpan={2}
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
                    <FileBox
                      field="stampStyle2"
                      label="Company Stamp"
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
                    <FileBox
                      field="signStyle2"
                      label="Authorized Signature"
                      previews={previews}
                      onFileChange={() => {}}
                      onRemoveFile={() => {}}
                      onPreview={onPreview}
                      disabled={isDisabled}
                    />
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
            className={`${btnClass} bg-white border-gray-300 text-gray-800 hover:bg-gray-100`}
            onClick={onCancel}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              ></path>
            </svg>
            Back to List
          </button>
        </div>
      </div>
    </>
  )
}

export default CompanyMasterView
