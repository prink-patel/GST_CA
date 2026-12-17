import React from 'react'
import PurchaseMasterAdd from './PurchaseMasterAdd'

const PurchaseMasterView = ({ record, onClose, showDeleteAction = false, onDelete }) => {
  return (
    <PurchaseMasterAdd
      initialData={record}
      onClose={onClose}
      onSave={null}
      readOnly={true}
      showDeleteAction={showDeleteAction}
      onDelete={onDelete}
    />
  )
}

export default PurchaseMasterView
