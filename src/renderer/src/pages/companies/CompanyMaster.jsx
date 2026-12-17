import React, { useState, useMemo, useEffect } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  permanentDeleteCompany,
  openCompanyAPI
} from '../../services/companyApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import SideDrawer from '../../components/common/SideDrawer'
import ConfirmModal from '../../components/common/ConfirmModal'

import CompanyMasterAdd, { INDIAN_STATES } from './CompanyMasterAdd'
import CompanyMasterUpdate from './CompanyMasterUpdate'
import CompanyMasterDelete from './CompanyMasterDelete'
import CompanyMasterView from './CompanyMasterView'

const defaultDrawerData = {
  id: 0,
  name: '',
  regType: 'Regular',
  gstin: '',
  stateCode: '',
  pan: '',
  address: '',
  pincode: '',
  city: '',
  state: '',
  contact: '',
  email: '',
  validFrom: '',
  validTo: '',
  status: 'active',
  logoStyle1: null,
  stampStyle1: null,
  signStyle1: null,
  logoStyle2: null,
  stampStyle2: null,
  signStyle2: null
}

const defaultPreviews = {
  logoStyle1: null,
  stampStyle1: null,
  signStyle1: null,
  logoStyle2: null,
  stampStyle2: null,
  signStyle2: null
}

const iconBtnClass =
  'p-1 text-gray-600 rounded-[3px] cursor-pointer transition-colors hover:bg-gray-200 hover:text-[#005fb8] outline-none'
const btnClass =
  'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border shadow-sm'

const DRAWER_WIDTH = '700px'

const CompanyMaster = () => {
  const { setCurrentCompany, currentCompany, clearCompany } = useCompanyStore()

  const [companies, setCompanies] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isShowingDeleted, setIsShowingDeleted] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')

  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [filters, setFilters] = useState({
    name: '',
    regType: '',
    gstin: '',
    pan: '',
    status: ''
  })
  const [activeFilterBox, setActiveFilterBox] = useState(null)

  const [drawer, setDrawer] = useState({
    isOpen: false,
    mode: 'add',
    data: { ...defaultDrawerData }
  })

  const [isSaving, setIsSaving] = useState(false)
  const [previews, setPreviews] = useState({ ...defaultPreviews })

  const [previewModal, setPreviewModal] = useState({
    isOpen: false,
    image: null,
    title: ''
  })

  // ─── Permanent Delete Confirm Modal State ──────────────────────────────────
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    companyId: null,
    companyName: ''
  })

  const openConfirmModal = (id, name) => {
    setConfirmModal({ isOpen: true, companyId: id, companyName: name })
  }

  const closeConfirmModal = () => {
    setConfirmModal({ isOpen: false, companyId: null, companyName: '' })
  }

  // ─── Fetch Companies ───────────────────────────────────────────────────────

  const fetchCompanies = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await getCompanies({
        showDeleted: isShowingDeleted,
        sortKey: sortConfig.key,
        sortDir: sortConfig.direction
      })
      setCompanies(data)
      return data
    } catch (err) {
      setError(err.message)
      return []
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [isShowingDeleted, sortConfig.key, sortConfig.direction])

  // ─── Filter Data ───────────────────────────────────────────────────────────

  const filteredData = useMemo(() => {
    let result = [...companies]

    if (globalSearch) {
      const lowerSearch = globalSearch.toLowerCase()
      const searchableFields = [
        'name',
        'regType',
        'gstin',
        'pan',
        'address',
        'pincode',
        'city',
        'state',
        'contact',
        'email',
        'validFrom',
        'validTo',
        'status',
        'deletedBy'
      ]
      result = result.filter((company) =>
        searchableFields.some((field) => {
          const value = company[field]
          return value && value.toString().toLowerCase().includes(lowerSearch)
        })
      )
    }

    if (filters.name)
      result = result.filter((c) =>
        c.name.toLowerCase().includes(filters.name.toLowerCase())
      )
    if (filters.regType)
      result = result.filter((c) => c.regType === filters.regType)
    if (filters.gstin)
      result = result.filter((c) =>
        (c.gstin || '').toLowerCase().includes(filters.gstin.toLowerCase())
      )
    if (filters.pan)
      result = result.filter((c) =>
        (c.pan || '').toLowerCase().includes(filters.pan.toLowerCase())
      )
    if (filters.status)
      result = result.filter((c) => c.status === filters.status)

    return result
  }, [companies, globalSearch, filters])

  // ─── Table Handlers ────────────────────────────────────────────────────────

  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc')
      direction = 'desc'
    setSortConfig({ key, direction })
  }

  const handleFilterChange = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  // ─── Drawer Handlers ───────────────────────────────────────────────────────

  const openDrawer = (mode, companyData = null) => {
    const data = companyData
      ? { ...defaultDrawerData, ...companyData }
      : { ...defaultDrawerData }
    setDrawer({ isOpen: true, mode, data })
    setPreviews(
      companyData
        ? {
            logoStyle1: companyData.logoStyle1 || null,
            stampStyle1: companyData.stampStyle1 || null,
            signStyle1: companyData.signStyle1 || null,
            logoStyle2: companyData.logoStyle2 || null,
            stampStyle2: companyData.stampStyle2 || null,
            signStyle2: companyData.signStyle2 || null
          }
        : { ...defaultPreviews }
    )
  }

  const closeDrawer = () => {
    setDrawer((prev) => ({ ...prev, isOpen: false }))
    setPreviews({ ...defaultPreviews })
  }

  // ─── File Handlers ─────────────────────────────────────────────────────────

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result)
      reader.onerror = (err) => reject(err)
    })

  const handleFileChange = async (field, e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.warn('Please select an image file.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warn('File size must be less than 2MB.')
      return
    }
    try {
      const base64 = await fileToBase64(file)
      setPreviews((prev) => ({ ...prev, [field]: base64 }))
      setDrawer((prev) => ({
        ...prev,
        data: { ...prev.data, [field]: base64 }
      }))
    } catch {
      toast.error('Failed to read file.')
    }
  }

  const handleRemoveFile = (field) => {
    setPreviews((prev) => ({ ...prev, [field]: null }))
    setDrawer((prev) => ({ ...prev, data: { ...prev.data, [field]: null } }))
  }

  // ─── Preview Modal ─────────────────────────────────────────────────────────

  const openPreviewModal = (image, title) =>
    setPreviewModal({ isOpen: true, image, title })

  const closePreviewModal = () =>
    setPreviewModal({ isOpen: false, image: null, title: '' })

  // ─── Form Change with Validations ──────────────────────────────────────────


  const handleFormChange = (field, value) => {
    setDrawer((prev) => {
      const newData = { ...prev.data, [field]: value }

      if (field === 'pincode') {
        newData.pincode = value.replace(/\D/g, '').slice(0, 6)
      }

      if (field === 'contact') {
        newData.contact = value.replace(/[^\d\s+\-()]/g, '').slice(0, 20)
      }

      if (field === 'regType') {
        if (value === 'Unregistered') {
          newData.gstin = ''
        }
      } else if (field === 'gstin') {
        const gstinUpper = (value || '').toUpperCase()
        newData.gstin = gstinUpper
        if (gstinUpper.length >= 12) {
          newData.pan = gstinUpper.substring(2, 12)
        }
        if (gstinUpper.length >= 2) {
          const code = gstinUpper.substring(0, 2)
          newData.stateCode = code
          const st = INDIAN_STATES?.find((s) => s.code === code)
          if (st) newData.state = st.name
        }
      } else if (field === 'stateCode') {
        const st = INDIAN_STATES?.find((s) => s.code === value)
        if (st) newData.state = st.name
      }

      return { ...prev, data: newData }
    })
  }



  // ─── Toggle Status ─────────────────────────────────────────────────────────

  const toggleStatus = () => {
    setDrawer((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        status: prev.data.status === 'active' ? 'disabled' : 'active'
      }
    }))
  }

  // ─── Save (Add/Update) ─────────────────────────────────────────────────────

  const saveData = async () => {
    if (!drawer.data.name.trim()) {
      toast.warn('Company Name is required.')
      return
    }

    if (isSaving) return
    setIsSaving(true)

    try {
      const payload = { ...drawer.data }

      if (drawer.mode === 'add') {
        const newCompany = await createCompany(payload)
        closeDrawer()
        toast.success('Company created successfully!')

        if (!currentCompany) {
          try {
            await openCompanyAPI(newCompany.id)
            setCurrentCompany({ ...newCompany, isOpened: true })
          } catch (openErr) {
            console.error('Auto-open failed:', openErr)
          }
        }

        await fetchCompanies()
      } else if (drawer.mode === 'edit') {
        await updateCompany(drawer.data.id, payload)
        closeDrawer()
        toast.success('Company updated successfully!')
        await fetchCompanies()

        if (currentCompany?.id === drawer.data.id) {
          setCurrentCompany({ ...drawer.data, isOpened: true })
        }
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  // ─── Delete ────────────────────────────────────────────────────────────────

  const deleteData = async () => {
    if (isSaving) return
    setIsSaving(true)

    const deletedId = drawer.data.id
    const wasCurrentCompany = currentCompany?.id === deletedId

    try {
      await deleteCompany(deletedId, 'Admin')
      closeDrawer()
      toast.success('Company deleted successfully.')
      await fetchCompanies()

      if (wasCurrentCompany) {
        clearCompany()
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  // ─── Open Company ──────────────────────────────────────────────────────────

  const openCompany = async (id) => {
    try {
      await openCompanyAPI(id)
      const company = companies.find((c) => c.id === id)
      if (company) {
        setCurrentCompany({ ...company, isOpened: true })
        toast.success(`${company.name} opened successfully.`)
      }
      await fetchCompanies()
    } catch (err) {
      toast.error(err.message)
    }
  }

  // ─── Permanent Delete ──────────────────────────────────────────────────────

  const clearPermanently = async () => {
    const id = confirmModal.companyId
    const wasCurrentCompany = currentCompany?.id === id

    try {
      await permanentDeleteCompany(id)
      toast.success('Company permanently deleted.')
      closeConfirmModal()
      await fetchCompanies()

      if (wasCurrentCompany) {
        clearCompany()
      }
    } catch (err) {
      toast.error(err.message)
    }
  }

  // ─── Keyboard Shortcuts ────────────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (previewModal.isOpen) closePreviewModal()
        else if (drawer.isOpen) closeDrawer()
      }
      if (
        e.key === 'F2' &&
        drawer.isOpen &&
        (drawer.mode === 'add' || drawer.mode === 'edit')
      ) {
        e.preventDefault()
        saveData()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    drawer.isOpen,
    drawer.mode,
    drawer.data,
    previewModal.isOpen,
    isSaving
  ])

  // ─── Columns ───────────────────────────────────────────────────────────────

  const columns = useMemo(() => {
    return [
      { id: 'name', label: 'Company Name', minWidth: '180px', filter: true },
      {
        id: 'regType',
        label: 'Registration Type',
        filter: true,
        isSelect: true,
        selectOptions: [
          'Regular',
          'Composition',
          'Composition_10_2A',
          'SEZ_Unit',
          'Casual',
          'Non_Resident',
          'ISD',
          'TDS_TCS',
          'UIN',
          'Unregistered'
        ]
      },
      { id: 'gstin', label: 'GSTIN', filter: true },
      { id: 'pan', label: 'PAN', filter: true },
      { id: 'valid', label: 'Valid Date', width: '160px' },
      {
        id: 'status',
        label: 'Status',
        width: '90px',
        center: true,
        filter: !isShowingDeleted,
        isSelect: true,
        selectOptions: ['active', 'disabled']
      },
      { id: 'action', label: 'Action', width: '90px', center: true },
      { id: 'view', label: 'View', width: '60px', center: true },
      ...(isShowingDeleted
        ? [{ id: 'deletedBy', label: 'Deleted By', width: '140px' }]
        : [{ id: 'edit', label: 'Edit', width: '60px', center: true }]),
      { id: 'delete', label: 'Delete', width: '60px', center: true }
    ]
  }, [isShowingDeleted])

  // ─── Render Row ────────────────────────────────────────────────────────────

  const renderRow = (row) => (
    <tr key={row.id} className="hover:bg-blue-50/50 group">
      <td
        className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${
          row.status !== 'active'
            ? 'text-gray-500'
            : 'text-[#005fb8] font-medium'
        }`}
      >
        {row.name}
        {row.status === 'disabled' && (
          <span className="text-red-500 ml-1">(Disabled)</span>
        )}
      </td>

      <td
        className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${
          row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'
        }`}
      >
        {row.regType}
      </td>

      <td
        className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${
          row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'
        }`}
      >
        {row.gstin}
      </td>

      <td
        className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${
          row.status !== 'active' ? 'text-gray-500' : 'text-gray-700'
        }`}
      >
        {row.pan}
      </td>

      <td className="px-3 py-1.5 text-[12px] border-b border-r border-gray-200 text-gray-500">
        {row.validFrom && row.validTo
          ? `${row.validFrom} - ${row.validTo}`
          : ''}
      </td>

      <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
        <span
          className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${
            row.status === 'active'
              ? 'bg-green-100 text-green-800 border-green-200'
              : row.status === 'deleted'
                ? 'bg-red-100 text-red-800 border-red-200'
                : 'bg-red-100 text-red-600 border-red-200'
          }`}
        >
          {row.status}
        </span>
      </td>

      <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
        {row.status === 'active' ? (
          row.isOpened ? (
            <span className="text-[11px] text-[#005fb8] font-semibold flex items-center justify-center gap-1 bg-blue-50 border border-blue-200 px-2 py-1 rounded-sm shadow-sm mx-auto w-fit">
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                ></path>
              </svg>
              Opened
            </span>
          ) : (
            <button
              className={`${iconBtnClass} mx-auto block hover:bg-blue-100 hover:text-[#005fb8]`}
              title="Open Company"
              onClick={() => openCompany(row.id)}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                ></path>
              </svg>
            </button>
          )
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </td>

      <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
        <button
          className={`${iconBtnClass} mx-auto block`}
          onClick={() => openDrawer('view', row)}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            ></path>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
            ></path>
          </svg>
        </button>
      </td>

      {isShowingDeleted ? (
        <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">
          {row.deletedBy}
        </td>
      ) : (
        <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
          <button
            className={`${iconBtnClass} mx-auto block`}
            onClick={() => openDrawer('edit', row)}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              ></path>
            </svg>
          </button>
        </td>
      )}

      <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
        {isShowingDeleted ? (
          <button
            className={`${iconBtnClass} text-red-500 hover:bg-red-100 hover:text-red-700 mx-auto block`}
            title="Clear Permanently"
            onClick={() => openConfirmModal(row.id, row.name)}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              ></path>
            </svg>
          </button>
        ) : row.isOpened ? (
          <div className="flex justify-center">
            <span
              className="p-1 text-gray-300 cursor-not-allowed"
              title="Cannot delete an opened company."
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                ></path>
              </svg>
            </span>
          </div>
        ) : (
          <button
            className={`${iconBtnClass} text-red-500 hover:bg-red-50 hover:text-red-700 mx-auto block`}
            title="Delete Company"
            onClick={() => openDrawer('delete', row)}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              ></path>
            </svg>
          </button>
        )}
      </td>
    </tr>
  )

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex-1 flex flex-col bg-white relative z-10 overflow-hidden w-full h-full">
      <ToastContainer
        position="bottom-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />

      <PageHeader
        title={isShowingDeleted ? 'Deleted Companies' : 'Company Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="Add Company"
        onAdd={() => openDrawer('add')}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted(!isShowingDeleted)
          setSortConfig({ key: null, direction: 'asc' })
        }}
        deletedToggleLabels={{
          active: 'Active Companies',
          deleted: 'Deleted Companies'
        }}
        searchValue={globalSearch}
        onSearchChange={setGlobalSearch}
        searchPlaceholder="Search companies..."
      />

      {!isLoading &&
        !isShowingDeleted &&
        companies.filter((c) => c.status !== 'deleted').length === 0 && (
          <div className="mx-4 mt-4 px-4 py-4 bg-blue-50 border border-blue-200 rounded-[4px] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <svg
                className="w-5 h-5 text-[#005fb8] shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                ></path>
              </svg>
              <div>
                <p className="text-sm font-semibold text-[#005fb8]">
                  No Company Found
                </p>
                <p className="text-xs text-blue-600 mt-0.5">
                  Get started by adding your first company to the system.
                </p>
              </div>
            </div>
            <button
              className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent`}
              onClick={() => openDrawer('add')}
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 4v16m8-8H4"
                ></path>
              </svg>
              Add New Company
            </button>
          </div>
        )}

      <DataGrid
        columns={columns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading companies..."
        error={error}
        onRetry={fetchCompanies}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage="No companies found."
        emptyColSpan={columns.length}
      />

      <PageFooter recordCount={filteredData.length} />

      <SideDrawer isOpen={drawer.isOpen} width={DRAWER_WIDTH}>
        {drawer.mode === 'add' && (
          <CompanyMasterAdd
            data={drawer.data}
            onChange={handleFormChange}
            onSave={saveData}
            onCancel={closeDrawer}
            isSaving={isSaving}
            previews={previews}
            onFileChange={handleFileChange}
            onRemoveFile={handleRemoveFile}
            onPreview={openPreviewModal}
          />
        )}
        {drawer.mode === 'edit' && (
          <CompanyMasterUpdate
            data={drawer.data}
            onChange={handleFormChange}
            onSave={saveData}
            onCancel={closeDrawer}
            isSaving={isSaving}
            previews={previews}
            onFileChange={handleFileChange}
            onRemoveFile={handleRemoveFile}
            onPreview={openPreviewModal}
            onToggleStatus={toggleStatus}
          />
        )}
        {drawer.mode === 'delete' && (
          <CompanyMasterDelete
            data={drawer.data}
            onDelete={deleteData}
            onCancel={closeDrawer}
            isSaving={isSaving}
            previews={previews}
            onPreview={openPreviewModal}
          />
        )}
        {drawer.mode === 'view' && (
          <CompanyMasterView
            data={drawer.data}
            onCancel={closeDrawer}
            previews={previews}
            onPreview={openPreviewModal}
          />
        )}
      </SideDrawer>

      {/* ─── Image Preview Modal ─────────────────────────────────────────────── */}
      {previewModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={closePreviewModal}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-gray-100 flex justify-between items-center border-b">
              <h3 className="text-sm font-semibold text-gray-800">
                {previewModal.title}
              </h3>
              <button
                onClick={closePreviewModal}
                className="text-gray-500 hover:text-gray-700 text-xl font-bold w-8 h-8 flex items-center justify-center rounded hover:bg-gray-200"
              >
                ×
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-gray-50">
              <img
                src={previewModal.image}
                alt={previewModal.title}
                className="max-w-full max-h-[70vh] object-contain"
              />
            </div>
            <div className="px-4 py-3 bg-gray-100 border-t text-right">
              <button
                onClick={closePreviewModal}
                className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent`}
              >
                Close (ESC)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Permanent Delete Confirm Modal ──────────────────────────────────── */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Permanent Delete"
        message={`Are you sure you want to permanently delete "${confirmModal.companyName}"? All data including records, files and settings will be permanently removed from the system.`}
        confirmText="Delete Permanently"
        cancelText="Cancel"
        variant="danger"
        onConfirm={clearPermanently}
        onCancel={closeConfirmModal}
      />
    </div>
  )
}

export default CompanyMaster
