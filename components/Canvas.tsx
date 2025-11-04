'use client'

import { useEffect, useRef, useState } from 'react'
import { Frame } from './VideoEditor'

interface CanvasProps {
  width: number
  height: number
  frameData?: Frame
  onSave: (dataUrl: string, thumbnail: string) => void
  onCanvasChange: (data: any) => void
}

export function Canvas({ width, height, frameData, onSave, onCanvasChange }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentColor, setCurrentColor] = useState('#ffffff')
  const [brushSize, setBrushSize] = useState(5)
  const [tool, setTool] = useState<'brush' | 'eraser' | 'fill'>('brush')
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    setCtx(context)

    // Load frame data if exists
    if (frameData?.dataUrl) {
      const img = new Image()
      img.onload = () => {
        context.clearRect(0, 0, width, height)
        context.drawImage(img, 0, 0)
      }
      img.src = frameData.dataUrl
    } else {
      context.fillStyle = '#000000'
      context.fillRect(0, 0, width, height)
    }
  }, [frameData, width, height])

  useEffect(() => {
    if (hasChanges && ctx && canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png')
      const thumbnailCanvas = document.createElement('canvas')
      thumbnailCanvas.width = 160
      thumbnailCanvas.height = 90
      const thumbCtx = thumbnailCanvas.getContext('2d')
      if (thumbCtx) {
        thumbCtx.drawImage(canvasRef.current, 0, 0, 160, 90)
        const thumbnail = thumbnailCanvas.toDataURL('image/jpeg', 0.7)
        onSave(dataUrl, thumbnail)
      }
      setHasChanges(false)
    }
  }, [hasChanges, ctx, onSave])

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!ctx) return
    setIsDrawing(true)
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const x = ((e.clientX - rect.left) / rect.width) * width
    const y = ((e.clientY - rect.top) / rect.height) * height

    if (tool === 'fill') {
      floodFill(x, y, currentColor)
      setHasChanges(true)
    } else {
      ctx.beginPath()
      ctx.moveTo(x, y)
    }
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !ctx || tool === 'fill') return

    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const x = ((e.clientX - rect.left) / rect.width) * width
    const y = ((e.clientY - rect.top) / rect.height) * height

    ctx.lineTo(x, y)
    ctx.strokeStyle = tool === 'eraser' ? '#000000' : currentColor
    ctx.lineWidth = brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  const stopDrawing = () => {
    if (isDrawing && tool !== 'fill') {
      setHasChanges(true)
    }
    setIsDrawing(false)
  }

  const floodFill = (startX: number, startY: number, fillColor: string) => {
    if (!ctx) return

    const imageData = ctx.getImageData(0, 0, width, height)
    const pixels = imageData.data

    const startPos = (Math.floor(startY) * width + Math.floor(startX)) * 4
    const startR = pixels[startPos]
    const startG = pixels[startPos + 1]
    const startB = pixels[startPos + 2]

    const fillRGB = hexToRgb(fillColor)
    if (!fillRGB) return

    if (startR === fillRGB.r && startG === fillRGB.g && startB === fillRGB.b) return

    const stack: [number, number][] = [[Math.floor(startX), Math.floor(startY)]]
    const visited = new Set<string>()

    while (stack.length > 0) {
      const [x, y] = stack.pop()!
      const key = `${x},${y}`

      if (visited.has(key)) continue
      if (x < 0 || x >= width || y < 0 || y >= height) continue

      visited.add(key)

      const pos = (y * width + x) * 4
      const r = pixels[pos]
      const g = pixels[pos + 1]
      const b = pixels[pos + 2]

      if (r === startR && g === startG && b === startB) {
        pixels[pos] = fillRGB.r
        pixels[pos + 1] = fillRGB.g
        pixels[pos + 2] = fillRGB.b
        pixels[pos + 3] = 255

        stack.push([x + 1, y])
        stack.push([x - 1, y])
        stack.push([x, y + 1])
        stack.push([x, y - 1])
      }
    }

    ctx.putImageData(imageData, 0, 0)
  }

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null
  }

  const clearCanvas = () => {
    if (!ctx) return
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, width, height)
    setHasChanges(true)
  }

  const addText = () => {
    const text = prompt('Enter text:')
    if (!text || !ctx) return

    ctx.font = '48px Arial'
    ctx.fillStyle = currentColor
    ctx.textAlign = 'center'
    ctx.fillText(text, width / 2, height / 2)
    setHasChanges(true)
  }

  const addShape = (shape: 'rect' | 'circle') => {
    if (!ctx) return

    ctx.fillStyle = currentColor
    if (shape === 'rect') {
      ctx.fillRect(width / 3, height / 3, width / 3, height / 3)
    } else {
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, Math.min(width, height) / 6, 0, Math.PI * 2)
      ctx.fill()
    }
    setHasChanges(true)
  }

  const uploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !ctx) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(width / img.width, height / img.height, 1)
        const x = (width - img.width * scale) / 2
        const y = (height - img.height * scale) / 2
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale)
        setHasChanges(true)
      }
      img.src = event.target?.result as string
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col">
      {/* Drawing Tools */}
      <div className="bg-gray-800 p-4 flex flex-wrap items-center gap-4 border-b border-gray-700">
        <div className="flex gap-2">
          <button
            onClick={() => setTool('brush')}
            className={`px-4 py-2 rounded ${tool === 'brush' ? 'bg-blue-600' : 'bg-gray-700'} hover:bg-blue-700 transition-colors`}
          >
            Brush
          </button>
          <button
            onClick={() => setTool('eraser')}
            className={`px-4 py-2 rounded ${tool === 'eraser' ? 'bg-blue-600' : 'bg-gray-700'} hover:bg-blue-700 transition-colors`}
          >
            Eraser
          </button>
          <button
            onClick={() => setTool('fill')}
            className={`px-4 py-2 rounded ${tool === 'fill' ? 'bg-blue-600' : 'bg-gray-700'} hover:bg-blue-700 transition-colors`}
          >
            Fill
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-300">Color:</label>
          <input
            type="color"
            value={currentColor}
            onChange={(e) => setCurrentColor(e.target.value)}
            className="w-12 h-10 rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-300">Size:</label>
          <input
            type="range"
            min="1"
            max="50"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm text-gray-300 w-8">{brushSize}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={addText}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Text
          </button>
          <button
            onClick={() => addShape('rect')}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Rectangle
          </button>
          <button
            onClick={() => addShape('circle')}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Circle
          </button>
          <label className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors cursor-pointer">
            Upload Image
            <input
              type="file"
              accept="image/*"
              onChange={uploadImage}
              className="hidden"
            />
          </label>
          <button
            onClick={clearCanvas}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        className="cursor-crosshair"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      />
    </div>
  )
}
