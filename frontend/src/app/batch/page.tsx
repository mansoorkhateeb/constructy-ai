'use client'

import BatchCreateForm from '@/components/batch-create-form'

export default function NewBatchPage() {
  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <div className="px-4 py-6 sm:py-10">
        <BatchCreateForm mode="standalone" />
      </div>
    </div>
  )
}
