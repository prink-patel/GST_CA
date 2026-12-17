

import React from 'react'
import SalesMasterAdd from './SalesMasterAdd'

const SalesMasterUpdate = ({ record, onUpdate, onClose }) => {
  return (
    <SalesMasterAdd
      initialData={record}
      onSave={onUpdate}
      onClose={onClose}
      isEditMode={true}
      readOnly={false}
    />
  )
}

export default SalesMasterUpdate