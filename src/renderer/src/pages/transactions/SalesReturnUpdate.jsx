

import React from 'react'
import SalesReturnAdd from './SalesReturnAdd'

const SalesReturnUpdate = ({ record, onUpdate, onClose }) => {
  return (
    <SalesReturnAdd
      initialData={record}
      onSave={onUpdate}
      onClose={onClose}
      isEditMode={true}
      readOnly={false}
    />
  )
}

export default SalesReturnUpdate