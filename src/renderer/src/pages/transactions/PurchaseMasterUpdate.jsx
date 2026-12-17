import React from 'react'
import PurchaseMasterAdd from './PurchaseMasterAdd'

const PurchaseMasterUpdate = ({ record, onClose, onSave }) => {
  // record is the full API record from PurchaseMaster list
  // PurchaseMasterAdd handles mapping internally via mapRecordToForm
  return (
    <PurchaseMasterAdd
      initialData={record}
      onClose={onClose}
      onSave={onSave}
      readOnly={false}
    />
  )
}

export default PurchaseMasterUpdate
