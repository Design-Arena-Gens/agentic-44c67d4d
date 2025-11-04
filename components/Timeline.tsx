'use client'

import { Frame } from './VideoEditor'
import { Trash2, Copy, Clock } from 'lucide-react'

interface TimelineProps {
  frames: Frame[]
  currentFrameIndex: number
  onFrameSelect: (index: number) => void
  onFrameDurationChange: (index: number, duration: number) => void
  onFrameDelete: (index: number) => void
  onFrameDuplicate: (index: number) => void
}

export function Timeline({
  frames,
  currentFrameIndex,
  onFrameSelect,
  onFrameDurationChange,
  onFrameDelete,
  onFrameDuplicate
}: TimelineProps) {
  return (
    <div className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <Clock size={18} className="text-gray-400" />
        <h3 className="text-lg font-semibold text-white">Timeline</h3>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4" style={{ maxHeight: '200px' }}>
        {frames.map((frame, index) => (
          <div
            key={frame.id}
            className={`flex-shrink-0 w-40 border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
              currentFrameIndex === index
                ? 'border-blue-500 shadow-lg shadow-blue-500/50'
                : 'border-gray-600 hover:border-gray-500'
            }`}
            onClick={() => onFrameSelect(index)}
          >
            {/* Thumbnail */}
            <div className="w-full h-24 bg-black flex items-center justify-center">
              {frame.thumbnail ? (
                <img
                  src={frame.thumbnail}
                  alt={`Frame ${index + 1}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-gray-500 text-sm">Empty Frame</span>
              )}
            </div>

            {/* Frame Info */}
            <div className="bg-gray-800 p-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-300">
                  Frame {index + 1}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onFrameDuplicate(index)
                    }}
                    className="p-1 hover:bg-gray-700 rounded transition-colors"
                    title="Duplicate frame"
                  >
                    <Copy size={14} className="text-gray-400" />
                  </button>
                  {frames.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onFrameDelete(index)
                      }}
                      className="p-1 hover:bg-red-700 rounded transition-colors"
                      title="Delete frame"
                    >
                      <Trash2 size={14} className="text-red-400" />
                    </button>
                  )}
                </div>
              </div>

              {/* Duration Control */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-400">Duration:</label>
                <input
                  type="number"
                  min="100"
                  max="10000"
                  step="100"
                  value={frame.duration}
                  onChange={(e) => {
                    e.stopPropagation()
                    onFrameDurationChange(index, Number(e.target.value))
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-16 px-1 py-0.5 text-xs bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                />
                <span className="text-xs text-gray-400">ms</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
