import React from 'react'
import PurchaseReturnAdd from './PurchaseReturnAdd'

const PurchaseReturnView = ({ record, onClose }) => {
  return (
    <PurchaseReturnAdd
      isEdit={false}
      readOnly={true}
      initialData={record}
      onClose={onClose}
      onSave={null}
    />
  )
}

export default PurchaseReturnView
