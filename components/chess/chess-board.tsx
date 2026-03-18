"use client"

import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { 
  Piece, 
  Square, 
  GameState, 
  PIECE_SYMBOLS, 
  FILES, 
  RANKS 
} from '@/lib/chess-types'
import { getValidMoves } from '@/lib/chess-logic'

interface ChessBoardProps {
  gameState: GameState
  onMove: (from: Square, to: Square) => void
  flipped?: boolean
  lastMove?: { from: Square; to: Square } | null
  suggestedMove?: { from: Square; to: Square } | null
}

export function ChessBoard({ 
  gameState, 
  onMove, 
  flipped = false,
  lastMove,
  suggestedMove
}: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [validMoves, setValidMoves] = useState<Square[]>([])
  const [draggedPiece, setDraggedPiece] = useState<{ piece: Piece; from: Square } | null>(null)

  const handleSquareClick = useCallback((row: number, col: number) => {
    const clickedSquare = { row, col }
    const piece = gameState.board[row][col]

    if (selectedSquare) {
      // Try to make a move
      const isValidMove = validMoves.some(
        m => m.row === row && m.col === col
      )
      
      if (isValidMove) {
        onMove(selectedSquare, clickedSquare)
        setSelectedSquare(null)
        setValidMoves([])
      } else if (piece && piece.color === gameState.turn) {
        // Select new piece
        setSelectedSquare(clickedSquare)
        setValidMoves(getValidMoves(gameState, clickedSquare))
      } else {
        setSelectedSquare(null)
        setValidMoves([])
      }
    } else if (piece && piece.color === gameState.turn) {
      setSelectedSquare(clickedSquare)
      setValidMoves(getValidMoves(gameState, clickedSquare))
    }
  }, [selectedSquare, validMoves, gameState, onMove])

  const handleDragStart = useCallback((e: React.DragEvent, row: number, col: number) => {
    const piece = gameState.board[row][col]
    if (piece && piece.color === gameState.turn) {
      setDraggedPiece({ piece, from: { row, col } })
      setSelectedSquare({ row, col })
      setValidMoves(getValidMoves(gameState, { row, col }))
      e.dataTransfer.effectAllowed = 'move'
    }
  }, [gameState])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const handleDrop = useCallback((e: React.DragEvent, row: number, col: number) => {
    e.preventDefault()
    if (draggedPiece) {
      const isValidMove = validMoves.some(m => m.row === row && m.col === col)
      if (isValidMove) {
        onMove(draggedPiece.from, { row, col })
      }
    }
    setDraggedPiece(null)
    setSelectedSquare(null)
    setValidMoves([])
  }, [draggedPiece, validMoves, onMove])

  const handleDragEnd = useCallback(() => {
    setDraggedPiece(null)
    setSelectedSquare(null)
    setValidMoves([])
  }, [])

  const isSquareHighlighted = (row: number, col: number) => {
    if (lastMove) {
      if ((lastMove.from.row === row && lastMove.from.col === col) ||
          (lastMove.to.row === row && lastMove.to.col === col)) {
        return 'last-move'
      }
    }
    if (suggestedMove) {
      if ((suggestedMove.from.row === row && suggestedMove.from.col === col) ||
          (suggestedMove.to.row === row && suggestedMove.to.col === col)) {
        return 'suggested'
      }
    }
    return null
  }

  const renderSquare = (row: number, col: number) => {
    const displayRow = flipped ? 7 - row : row
    const displayCol = flipped ? 7 - col : col
    const actualRow = flipped ? 7 - displayRow : displayRow
    const actualCol = flipped ? 7 - displayCol : displayCol
    
    const piece = gameState.board[actualRow][actualCol]
    const isLight = (displayRow + displayCol) % 2 === 0
    const isSelected = selectedSquare?.row === actualRow && selectedSquare?.col === actualCol
    const isValidMove = validMoves.some(m => m.row === actualRow && m.col === actualCol)
    const isCapture = isValidMove && piece !== null
    const highlight = isSquareHighlighted(actualRow, actualCol)

    return (
      <div
        key={`${displayRow}-${displayCol}`}
        className={cn(
          "relative flex items-center justify-center cursor-pointer transition-all duration-150",
          "select-none w-full h-full",
          isLight ? "bg-square-light" : "bg-square-dark",
          isSelected && "bg-square-selected ring-2 ring-inset ring-primary/50",
          highlight === 'last-move' && "bg-square-highlight",
          highlight === 'suggested' && "ring-2 ring-inset ring-primary shadow-inner shadow-primary/20"
        )}
        onClick={() => handleSquareClick(actualRow, actualCol)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, actualRow, actualCol)}
      >
        {/* File and rank labels */}
        {displayRow === 7 && (
          <span className={cn(
            "absolute bottom-0.5 right-1 text-[10px] font-medium",
            isLight ? "text-square-dark" : "text-square-light"
          )}>
            {FILES[actualCol]}
          </span>
        )}
        {displayCol === 0 && (
          <span className={cn(
            "absolute top-0.5 left-1 text-[10px] font-medium",
            isLight ? "text-square-dark" : "text-square-light"
          )}>
            {RANKS[actualRow]}
          </span>
        )}

        {/* Valid move indicator */}
        {isValidMove && !isCapture && (
          <div className="absolute w-3 h-3 rounded-full bg-primary/40 shadow-sm shadow-primary/30" />
        )}
        {isCapture && (
          <div className="absolute inset-1 border-[3px] border-primary/40 rounded-full" />
        )}

        {/* Piece */}
        {piece && (
          <span
            className={cn(
              "text-4xl sm:text-5xl cursor-grab active:cursor-grabbing",
              "transition-all duration-150 hover:scale-110",
              piece.color === 'w' 
                ? "drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]" 
                : "drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
            )}
            draggable
            onDragStart={(e) => handleDragStart(e, actualRow, actualCol)}
            onDragEnd={handleDragEnd}
          >
            {PIECE_SYMBOLS[piece.type][piece.color]}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="w-full max-w-[560px] mx-auto">
      <div 
        className="grid grid-cols-8 grid-rows-8 gap-0 border border-border/50 rounded-xl overflow-hidden shadow-2xl shadow-primary/5 ring-1 ring-white/5"
        style={{ aspectRatio: '1 / 1' }}
      >
        {Array.from({ length: 64 }, (_, i) => {
          const row = Math.floor(i / 8)
          const col = i % 8
          return renderSquare(row, col)
        })}
      </div>
    </div>
  )
}
