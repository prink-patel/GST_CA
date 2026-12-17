import React from 'react'
import PurchaseReturnAdd from './PurchaseReturnAdd'

const PurchaseReturnUpdate = ({ record, onClose, onSave }) => {
  return (
    <PurchaseReturnAdd
      isEdit={true}
      readOnly={false}
      initialData={record}
      onClose={onClose}
      onSave={onSave}
    />
  )
}

export default PurchaseReturnUpdate
