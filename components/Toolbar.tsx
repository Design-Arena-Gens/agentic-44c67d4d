'use client'

import { Plus } from 'lucide-react'

interface ToolbarProps {
  onAddFrame: () => void
}

export function Toolbar({ onAddFrame }: ToolbarProps) {
  return (
    <div className="flex gap-2">
      <button
        onClick={onAddFrame}
        className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-medium transition-colors"
      >
        <Plus size={20} />
        Add New Frame
      </button>
    </div>
  )
}
