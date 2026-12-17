

import React from 'react'
import SalesReturnAdd from './SalesReturnAdd'

const SalesReturnView = ({ record, onClose }) => {
  return (
    <SalesReturnAdd
      initialData={record}
      onSave={() => {}}
      onClose={onClose}
      isEditMode={false}
      readOnly={true}
    />
  )
}

export default SalesReturnView
