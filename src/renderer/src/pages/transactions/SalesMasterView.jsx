

import React from 'react'
import SalesMasterAdd from './SalesMasterAdd'

const SalesMasterView = ({ record, onClose }) => {
  return (
    <SalesMasterAdd
      initialData={record}
      onSave={() => {}}
      onClose={onClose}
      isEditMode={false}
      readOnly={true}
    />
  )
}

export default SalesMasterView