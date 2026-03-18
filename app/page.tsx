"use client"

import { useMemo, useState, useCallback, useEffect } from 'react'
import { ChessBoard } from '@/components/chess/chess-board'
import { AICoachSidebar, generateAnalysis, type AnalysisData } from '@/components/chess/ai-coach-sidebar'
import { GameState, Square, squareToNotation, notationToSquare } from '@/lib/chess-types'
import { createInitialGameState, makeMove, getValidMoves } from '@/lib/chess-logic'
import { useStockfish } from '@/hooks/useStockfish'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  RotateCw, 
  Settings, 
  Volume2,
  Github,
  Crown,
  Circle
} from 'lucide-react'

function gameStateToFen(state: GameState): string {
  const pieceToChar = (p: NonNullable<GameState["board"][number][number]>) => {
    const c = p.type
    return p.color === "w" ? c.toUpperCase() : c
  }

  const ranks = state.board.map((row) => {
    let out = ""
    let empty = 0
    for (const cell of row) {
      if (!cell) {
        empty++
        continue
      }
      if (empty > 0) {
        out += String(empty)
        empty = 0
      }
      out += pieceToChar(cell)
    }
    if (empty > 0) out += String(empty)
    return out
  })

  const placement = ranks.join("/")
  const activeColor = state.turn

  let castling = ""
  if (state.castlingRights.whiteKingside) castling += "K"
  if (state.castlingRights.whiteQueenside) castling += "Q"
  if (state.castlingRights.blackKingside) castling += "k"
  if (state.castlingRights.blackQueenside) castling += "q"
  if (!castling) castling = "-"

  const enPassant = state.enPassantTarget ? squareToNotation(state.enPassantTarget) : "-"
  const halfmoveClock = 0
  const fullmoveNumber = 1 + Math.floor(state.moveHistory.length / 2)

  return `${placement} ${activeColor} ${castling} ${enPassant} ${halfmoveClock} ${fullmoveNumber}`
}

function uciToSuggestedMove(uci: string | null): { from: Square; to: Square } | null {
  if (!uci) return null
  const s = uci.trim()
  if (s.length < 4) return null
  const from = s.slice(0, 2)
  const to = s.slice(2, 4)
  return { from: notationToSquare(from), to: notationToSquare(to) }
}

export default function ChessPage() {
  const [gameState, setGameState] = useState<GameState>(createInitialGameState)
  const [gameHistory, setGameHistory] = useState<GameState[]>([])
  const [flipped, setFlipped] = useState(false)
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null)
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const fen = useMemo(() => gameStateToFen(gameState), [gameState])
  const { bestmove, cp } = useStockfish(fen, { depth: 16 })
  const suggestedMove = useMemo(() => uciToSuggestedMove(bestmove), [bestmove])

  const handleMove = useCallback((from: Square, to: Square) => {
    const validMoves = getValidMoves(gameState, from)
    const isValid = validMoves.some(m => m.row === to.row && m.col === to.col)
    
    if (isValid) {
      setGameHistory(prev => [...prev, gameState])
      const newState = makeMove(gameState, from, to)
      setGameState(newState)
      setLastMove({ from, to })
    }
  }, [gameState])

  const handleNewGame = useCallback(() => {
    setGameState(createInitialGameState())
    setGameHistory([])
    setLastMove(null)
  }, [])

  const handleUndo = useCallback(() => {
    if (gameHistory.length > 0) {
      const previousState = gameHistory[gameHistory.length - 1]
      setGameState(previousState)
      setGameHistory(prev => prev.slice(0, -1))
      
      if (previousState.moveHistory.length > 0) {
        const lastMoveData = previousState.moveHistory[previousState.moveHistory.length - 1]
        setLastMove({ from: lastMoveData.from, to: lastMoveData.to })
      } else {
        setLastMove(null)
      }
    }
  }, [gameHistory])

  const handleResign = useCallback(() => {
    // Could add a confirmation modal here
    handleNewGame()
  }, [handleNewGame])

  // Sync analysis when game state changes
  useEffect(() => {
    setIsAnalyzing(true)
    const timer = setTimeout(() => {
      setAnalysis(generateAnalysis(gameState))
      setIsAnalyzing(false)
    }, 400)
    return () => clearTimeout(timer)
  }, [gameState])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f') {
        setFlipped(prev => !prev)
      } else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
        handleUndo()
      } else if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        handleNewGame()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleUndo, handleNewGame])

  return (
    <div className="min-h-screen bg-background">
      {/* Subtle grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      
      {/* Header */}
      <header className="border-b border-border/50 bg-card/30 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center shadow-lg shadow-primary/10">
              <Crown className="h-5 w-5 text-primary" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">ChessMade</span>
              <Badge variant="outline" className="ml-2 text-[10px] bg-primary/10 border-primary/30 text-primary">
                PRO
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
              <Volume2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" asChild>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Github className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Chess Board Section */}
          <div className="flex-1 flex flex-col gap-4">
            {/* Player Info - Black */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card/40 backdrop-blur border border-border/50">
              <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center">
                <Circle className="h-6 w-6 fill-muted-foreground text-muted-foreground" />
              </div>
              <div className="flex-1">
                <div className="font-medium">Black</div>
                <div className="text-xs text-muted-foreground">Computer</div>
              </div>
              {gameState.turn === 'b' && !gameState.isCheckmate && !gameState.isStalemate && (
                <Badge className="bg-primary/20 text-primary border-primary/30">
                  To move
                </Badge>
              )}
              {gameState.isCheck && gameState.turn === 'b' && (
                <Badge variant="destructive">Check</Badge>
              )}
            </div>
            
            {/* Board with controls */}
            <div className="relative">
              <ChessBoard 
                gameState={gameState}
                onMove={handleMove}
                flipped={flipped}
                lastMove={lastMove}
                suggestedMove={suggestedMove}
              />
              
              {/* Flip Board Button */}
              <Button
                variant="outline"
                size="icon"
                className="absolute -bottom-12 left-1/2 -translate-x-1/2 h-8 w-8 bg-card/40 backdrop-blur border-border/50 hover:border-primary/30"
                onClick={() => setFlipped(prev => !prev)}
                title="Flip Board (F)"
              >
                <RotateCw className="h-4 w-4" />
              </Button>
            </div>

            {/* Player Info - White */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card/40 backdrop-blur border border-border/50 mt-6">
              <div className="w-10 h-10 rounded-lg bg-foreground/90 flex items-center justify-center">
                <Circle className="h-6 w-6 fill-background text-background" />
              </div>
              <div className="flex-1">
                <div className="font-medium">White</div>
                <div className="text-xs text-muted-foreground">You</div>
              </div>
              {gameState.turn === 'w' && !gameState.isCheckmate && !gameState.isStalemate && (
                <Badge className="bg-primary/20 text-primary border-primary/30">
                  To move
                </Badge>
              )}
              {gameState.isCheck && gameState.turn === 'w' && (
                <Badge variant="destructive">Check</Badge>
              )}
            </div>

            {/* Game Over Overlay */}
            {(gameState.isCheckmate || gameState.isStalemate) && (
              <div className="text-center p-6 bg-card/60 backdrop-blur-xl rounded-xl border border-border/50 shadow-xl">
                <h2 className="text-2xl font-bold mb-2">
                  {gameState.isCheckmate 
                    ? `${gameState.turn === 'w' ? 'Black' : 'White'} Wins!` 
                    : 'Draw by Stalemate'}
                </h2>
                <p className="text-muted-foreground mb-4">
                  {gameState.isCheckmate 
                    ? 'Checkmate! The game is over.'
                    : 'No legal moves available.'}
                </p>
                <Button onClick={handleNewGame} className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30">
                  Play Again
                </Button>
              </div>
            )}

            {/* Keyboard Shortcuts Help */}
            <div className="hidden lg:flex items-center justify-center gap-6 text-xs text-muted-foreground mt-4">
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-muted/50 border border-border/50 rounded text-[10px] font-mono">F</kbd>
                <span>Flip board</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-muted/50 border border-border/50 rounded text-[10px] font-mono">⌘Z</kbd>
                <span>Undo move</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-muted/50 border border-border/50 rounded text-[10px] font-mono">⌘N</kbd>
                <span>New game</span>
              </span>
            </div>
          </div>

          {/* AI Coach Sidebar */}
          <AICoachSidebar 
            gameState={gameState}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            onNewGame={handleNewGame}
            onUndoMove={handleUndo}
            onResign={handleResign}
          />
        </div>
      </main>
    </div>
  )
}
