'use client'

import { useState, useEffect, useRef } from 'react'
import { Canvas } from './Canvas'
import { Timeline } from './Timeline'
import { Toolbar } from './Toolbar'
import { ExportModal } from './ExportModal'
import { Play, Pause, SkipBack, SkipForward, Download } from 'lucide-react'

export interface Frame {
  id: string
  duration: number
  dataUrl: string
  thumbnail?: string
}

export interface VideoProject {
  frames: Frame[]
  fps: number
  width: number
  height: number
}

export function VideoEditor() {
  const [project, setProject] = useState<VideoProject>({
    frames: [],
    fps: 30,
    width: 1920,
    height: 1080
  })

  const [currentFrameIndex, setCurrentFrameIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [canvasData, setCanvasData] = useState<any>(null)
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (project.frames.length === 0) {
      addNewFrame()
    }
  }, [])

  useEffect(() => {
    if (isPlaying && project.frames.length > 0) {
      const frameDuration = project.frames[currentFrameIndex]?.duration || 1000
      playIntervalRef.current = setTimeout(() => {
        if (currentFrameIndex < project.frames.length - 1) {
          setCurrentFrameIndex(prev => prev + 1)
        } else {
          setIsPlaying(false)
        }
      }, frameDuration)
    }

    return () => {
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current)
      }
    }
  }, [isPlaying, currentFrameIndex, project.frames])

  const addNewFrame = () => {
    const newFrame: Frame = {
      id: `frame-${Date.now()}-${Math.random()}`,
      duration: 1000,
      dataUrl: '',
      thumbnail: ''
    }
    setProject(prev => ({
      ...prev,
      frames: [...prev.frames, newFrame]
    }))
    setCurrentFrameIndex(project.frames.length)
  }

  const duplicateFrame = (index: number) => {
    const frameToDuplicate = project.frames[index]
    const newFrame: Frame = {
      ...frameToDuplicate,
      id: `frame-${Date.now()}-${Math.random()}`
    }
    const newFrames = [...project.frames]
    newFrames.splice(index + 1, 0, newFrame)
    setProject(prev => ({ ...prev, frames: newFrames }))
    setCurrentFrameIndex(index + 1)
  }

  const deleteFrame = (index: number) => {
    if (project.frames.length <= 1) return
    const newFrames = project.frames.filter((_, i) => i !== index)
    setProject(prev => ({ ...prev, frames: newFrames }))
    if (currentFrameIndex >= newFrames.length) {
      setCurrentFrameIndex(newFrames.length - 1)
    }
  }

  const updateFrameDuration = (index: number, duration: number) => {
    const newFrames = [...project.frames]
    newFrames[index] = { ...newFrames[index], duration }
    setProject(prev => ({ ...prev, frames: newFrames }))
  }

  const updateFrame = (index: number, dataUrl: string, thumbnail: string) => {
    const newFrames = [...project.frames]
    newFrames[index] = { ...newFrames[index], dataUrl, thumbnail }
    setProject(prev => ({ ...prev, frames: newFrames }))
  }

  const saveCurrentFrame = (dataUrl: string, thumbnail: string) => {
    updateFrame(currentFrameIndex, dataUrl, thumbnail)
  }

  const togglePlayback = () => {
    setIsPlaying(!isPlaying)
  }

  const goToPreviousFrame = () => {
    if (currentFrameIndex > 0) {
      setCurrentFrameIndex(currentFrameIndex - 1)
      setIsPlaying(false)
    }
  }

  const goToNextFrame = () => {
    if (currentFrameIndex < project.frames.length - 1) {
      setCurrentFrameIndex(currentFrameIndex + 1)
      setIsPlaying(false)
    }
  }

  const getTotalDuration = () => {
    return project.frames.reduce((acc, frame) => acc + frame.duration, 0)
  }

  const totalSeconds = getTotalDuration() / 1000
  const maxDuration = 10 * 60 // 10 minutes in seconds

  return (
    <div className="flex flex-col h-screen bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Video Frame Editor</h1>
          <p className="text-sm text-gray-400">
            {project.frames.length} frames • {totalSeconds.toFixed(1)}s / {maxDuration}s • {project.width}x{project.height} @ {project.fps}fps
          </p>
        </div>
        <button
          onClick={() => setShowExport(true)}
          disabled={project.frames.length === 0 || !project.frames.some(f => f.dataUrl)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-colors"
        >
          <Download size={20} />
          Export Video
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-900">
          <div className="mb-4">
            <Toolbar onAddFrame={addNewFrame} />
          </div>

          <div className="bg-black rounded-lg shadow-2xl overflow-hidden" style={{ maxWidth: '90%', maxHeight: '70vh' }}>
            <Canvas
              width={project.width}
              height={project.height}
              frameData={project.frames[currentFrameIndex]}
              onSave={saveCurrentFrame}
              onCanvasChange={setCanvasData}
            />
          </div>

          {/* Playback Controls */}
          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={goToPreviousFrame}
              disabled={currentFrameIndex === 0}
              className="p-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <SkipBack size={24} />
            </button>

            <button
              onClick={togglePlayback}
              disabled={project.frames.length === 0}
              className="p-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-full transition-colors"
            >
              {isPlaying ? <Pause size={28} /> : <Play size={28} />}
            </button>

            <button
              onClick={goToNextFrame}
              disabled={currentFrameIndex >= project.frames.length - 1}
              className="p-3 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <SkipForward size={24} />
            </button>

            <span className="ml-4 text-gray-300 font-mono">
              Frame {currentFrameIndex + 1} / {project.frames.length}
            </span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-gray-800 border-t border-gray-700">
        <Timeline
          frames={project.frames}
          currentFrameIndex={currentFrameIndex}
          onFrameSelect={setCurrentFrameIndex}
          onFrameDurationChange={updateFrameDuration}
          onFrameDelete={deleteFrame}
          onFrameDuplicate={duplicateFrame}
        />
      </div>

      {/* Export Modal */}
      {showExport && (
        <ExportModal
          project={project}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  )
}
