'use client'

import { useState, useRef } from 'react'
import { VideoProject } from './VideoEditor'
import { X, Download, Loader } from 'lucide-react'

interface ExportModalProps {
  project: VideoProject
  onClose: () => void
}

export function ExportModal({ project, onClose }: ExportModalProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [quality, setQuality] = useState<'hd' | 'fullhd'>('fullhd')
  const videoRef = useRef<HTMLVideoElement>(null)

  const exportVideo = async () => {
    setIsExporting(true)
    setProgress(0)

    try {
      const canvas = document.createElement('canvas')
      const exportWidth = quality === 'fullhd' ? 1920 : 1280
      const exportHeight = quality === 'fullhd' ? 1080 : 720

      canvas.width = exportWidth
      canvas.height = exportHeight
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        throw new Error('Could not get canvas context')
      }

      // Use MediaRecorder API for video export
      const stream = canvas.captureStream(project.fps)
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 8000000 // 8 Mbps for HD quality
      })

      const chunks: Blob[] = []
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' })
        const url = URL.createObjectURL(blob)

        const a = document.createElement('a')
        a.href = url
        a.download = `video-${Date.now()}.webm`
        a.click()

        URL.revokeObjectURL(url)
        setIsExporting(false)
        setProgress(100)
      }

      mediaRecorder.start()

      // Render each frame
      let currentTime = 0
      for (let i = 0; i < project.frames.length; i++) {
        const frame = project.frames[i]
        setProgress(Math.round((i / project.frames.length) * 100))

        if (frame.dataUrl) {
          const img = new Image()
          await new Promise<void>((resolve) => {
            img.onload = () => {
              ctx.clearRect(0, 0, exportWidth, exportHeight)
              ctx.drawImage(img, 0, 0, exportWidth, exportHeight)
              resolve()
            }
            img.src = frame.dataUrl
          })

          // Wait for frame duration
          await new Promise(resolve => setTimeout(resolve, frame.duration))
        }
      }

      mediaRecorder.stop()

    } catch (error) {
      console.error('Export error:', error)
      alert('Error exporting video. Please try again.')
      setIsExporting(false)
    }
  }

  const totalDuration = project.frames.reduce((acc, f) => acc + f.duration, 0) / 1000
  const validFrames = project.frames.filter(f => f.dataUrl).length

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-2xl w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Export Video</h2>
          <button
            onClick={onClose}
            disabled={isExporting}
            className="p-2 hover:bg-gray-700 rounded transition-colors disabled:opacity-50"
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-6">
          {/* Project Info */}
          <div className="bg-gray-700 rounded-lg p-4">
            <h3 className="font-semibold mb-2 text-white">Project Details</h3>
            <div className="grid grid-cols-2 gap-2 text-sm text-gray-300">
              <div>Total Frames: {project.frames.length}</div>
              <div>Frames with Content: {validFrames}</div>
              <div>Duration: {totalDuration.toFixed(2)}s</div>
              <div>Frame Rate: {project.fps} fps</div>
            </div>
          </div>

          {/* Quality Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Export Quality
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setQuality('hd')}
                disabled={isExporting}
                className={`p-4 rounded-lg border-2 transition-all ${
                  quality === 'hd'
                    ? 'border-blue-500 bg-blue-500/20'
                    : 'border-gray-600 hover:border-gray-500'
                } disabled:opacity-50`}
              >
                <div className="font-semibold text-white">HD</div>
                <div className="text-sm text-gray-400">1280x720</div>
              </button>
              <button
                onClick={() => setQuality('fullhd')}
                disabled={isExporting}
                className={`p-4 rounded-lg border-2 transition-all ${
                  quality === 'fullhd'
                    ? 'border-blue-500 bg-blue-500/20'
                    : 'border-gray-600 hover:border-gray-500'
                } disabled:opacity-50`}
              >
                <div className="font-semibold text-white">Full HD</div>
                <div className="text-sm text-gray-400">1920x1080</div>
              </button>
            </div>
          </div>

          {/* Progress */}
          {isExporting && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">Exporting...</span>
                <span className="text-sm text-gray-300">{progress}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Export Button */}
          <button
            onClick={exportVideo}
            disabled={isExporting || validFrames === 0}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-colors"
          >
            {isExporting ? (
              <>
                <Loader size={20} className="animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download size={20} />
                Export Video
              </>
            )}
          </button>

          {validFrames === 0 && (
            <p className="text-sm text-red-400 text-center">
              No frames with content to export
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
