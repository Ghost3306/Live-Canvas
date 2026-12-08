import React, { useRef, useState, useEffect } from 'react'
import { ReactSketchCanvas } from 'react-sketch-canvas'
import './Canvas.css'

export default function Canvas({ code }) {
  const canvasRef = useRef(null)
  const [savedStrokes, setSavedStrokes] = useState([])
  const [isReplaying, setIsReplaying] = useState(false)
  const [strokeColor, setStrokeColor] = useState('#ff0000')
  const [strokeWidth, setStrokeWidth] = useState(4)
  const [isEraserOn, setIsEraserOn] = useState(false)
  const [copied, setCopied] = useState(false)
  const [socket, setSocket] = useState(null)
  const prevColorRef = useRef(strokeColor)

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8000")
    setSocket(ws)

    ws.onopen = () => {
      console.log("Connected to server")
      ws.send(JSON.stringify({ type: "join", room: code }))
    }

    ws.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data)

        if (data.type === "stroke" && data.stroke) {
          await drawIncomingStroke(data.stroke)
        }
      } catch (err) {
        console.error("Error parsing broadcast message:", err)
      }
    }

    ws.onclose = () => console.log("Disconnected from server")
    return () => ws.close()
  }, [code])

  const styles = {
    border: '1px solid rgba(15, 23, 42, 0.08)',
    borderRadius: '18px',
    margin: 'auto',
    display: 'block',
    backgroundColor: '#ffffff',
    boxShadow: '0 20px 50px -12px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05)',
    overflow: 'hidden',
  }

  const drawIncomingStroke = async (strokeData) => {
    if (!canvasRef.current || !strokeData) return

    try {
      const incomingColor = strokeData.strokeColor || "#000000"
      const incomingWidth = strokeData.strokeWidth || 2
      const paths = Array.isArray(strokeData.paths) ? strokeData.paths : []

      if (paths.length === 0) return

      const fullStroke = {
        drawMode: true,
        strokeColor: incomingColor,
        strokeWidth: incomingWidth,
        paths,
      }

      setSavedStrokes((prev) => [...prev, fullStroke])
      await canvasRef.current.loadPaths([fullStroke])
    } catch (err) {
      console.error("Error drawing incoming stroke:", err)
    }
  }

  const handleStroke = async () => {
    if (!canvasRef.current) return
    try {
      const strokes = await canvasRef.current.exportPaths()
      if (strokes?.length) {
        setSavedStrokes(strokes)

        if (socket && socket.readyState === WebSocket.OPEN) {
          const payload = {
            type: "stroke",
            room: code,
            stroke: strokes[strokes.length - 1],
          }
          socket.send(JSON.stringify(payload))
        }
      }
    } catch (err) {
      console.error('Error while exporting paths:', err)
    }
  }

  const handleReplay = async () => {
    if (!canvasRef.current || savedStrokes.length === 0) {
      console.warn('No saved strokes to replay.')
      return
    }

    setIsReplaying(true)
    await canvasRef.current.clearCanvas()

    const completedStrokes = []

    for (let s = 0; s < savedStrokes.length; s++) {
      const stroke = savedStrokes[s]
      if (!stroke.paths || stroke.paths.length === 0) continue

      const currentPoints = []

      for (let i = 0; i < stroke.paths.length; i++) {
        currentPoints.push(stroke.paths[i])

        await canvasRef.current.clearCanvas()
        await canvasRef.current.loadPaths([
          ...completedStrokes,
          {
            drawMode: true,
            strokeColor: stroke.strokeColor,
            strokeWidth: stroke.strokeWidth,
            paths: [...currentPoints],
          },
        ])

        await new Promise((r) => setTimeout(r, 10))
      }

      completedStrokes.push({
        drawMode: true,
        strokeColor: stroke.strokeColor,
        strokeWidth: stroke.strokeWidth,
        paths: [...currentPoints],
      })
    }

    setIsReplaying(false)
  }

  const handleClear = () => {
    if (!canvasRef.current) return
    canvasRef.current.clearCanvas()
  }

  const toggleEraser = () => {
    if (isEraserOn) {
      setIsEraserOn(false)
      setStrokeColor(prevColorRef.current || '#ff0000')
    } else {
      prevColorRef.current = strokeColor
      setStrokeColor('#ffffff')
      setIsEraserOn(true)
    }
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch (err) {
      console.error('Failed to copy room code:', err)
    }
  }

  const handleUndo = () => {
    if (!canvasRef.current) return
    canvasRef.current.undo()
  }

  const handleRedo = () => {
    if (!canvasRef.current) return
    canvasRef.current.redo()
  }

  const handleDownload = async () => {
    if (!canvasRef.current) return
    try {
      const dataUrl = await canvasRef.current.exportImage('png')
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = `live-canvas-${code || 'drawing'}.png`
      link.click()
    } catch (err) {
      console.error('Failed to export PNG:', err)
    }
  }

  return (
    <div className="canvas-workspace">
      <button
        type="button"
        onClick={handleCopyCode}
        className={`canvas-room-badge ${copied ? 'is-copied' : ''}`}
        title="Click to copy room code"
      >
        {copied ? 'Copied!' : `Your Canvas : ${code}`}
      </button>

      {/* Left Toolbar - Color + Width */}
      <div className="canvas-toolbar canvas-toolbar-left">
        <div className="tool-section">
          <strong className="tool-label">Color</strong>
          <input
            type="color"
            value={strokeColor}
            disabled={isEraserOn}
            onChange={(e) => setStrokeColor(e.target.value)}
            className="color-picker-input"
          />
        </div>

        <div className="tool-section">
          <strong className="tool-label">Width</strong>
          <input
            type="range"
            min="1"
            max="20"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="width-slider"
          />
          <div className="width-value">{strokeWidth}px</div>
        </div>
      </div>

      {/* Canvas */}
      <div className="canvas-board-wrapper">
        <ReactSketchCanvas
          ref={canvasRef}
          style={styles}
          width="1000px"
          height="600px"
          strokeWidth={strokeWidth}
          strokeColor={strokeColor}
          onStroke={handleStroke}
        />
      </div>

      {/* Right Toolbar - Preview + Actions */}
      <div className="canvas-toolbar canvas-toolbar-right">
        <div className="brush-preview-stage">
          <div
            className="brush-preview-dot"
            style={{
              backgroundColor: strokeColor,
              transform: `scale(${strokeWidth / 8})`,
            }}
            title={`Color: ${strokeColor}, Width: ${strokeWidth}px`}
          ></div>
        </div>

        <div className="canvas-btn-row">
          <button onClick={handleUndo} className="canvas-btn btn-secondary">
            Undo
          </button>
          <button onClick={handleRedo} className="canvas-btn btn-secondary">
            Redo
          </button>
        </div>

        <button
          onClick={toggleEraser}
          className={`canvas-btn btn-eraser ${isEraserOn ? 'is-active' : ''}`}
        >
          {isEraserOn ? 'Eraser On' : 'Eraser Off'}
        </button>

        <button onClick={handleClear} className="canvas-btn btn-clear">
          Clear Canvas
        </button>

        <button
          onClick={handleReplay}
          className={`canvas-btn btn-replay ${isReplaying ? 'is-replaying' : ''}`}
        >
          Replay Saved Strokes
        </button>

        <button onClick={handleDownload} className="canvas-btn btn-download">
          Download PNG
        </button>
      </div>
    </div>
  )
}