"use client"

import React from 'react'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { GameState, AnalysisLine } from '@/lib/chess-types'
import { 
  Cpu,
  Target,
  Lightbulb,
  RotateCcw,
  Flag,
  Plus,
  ChevronRight,
  Sparkles,
  Shield,
  Swords,
  Eye
} from 'lucide-react'

export interface ThreatAnalysis {
  type: 'attack' | 'defense' | 'tactical'
  piece: string
  description: string
  severity: 'high' | 'medium' | 'low'
}

export interface BestMoveAnalysis {
  move: string
  notation: string
  explanation: string
  continuation: string[]
  advantage: string
}

export type AnalysisData = {
  evaluation: number
  bestMove: BestMoveAnalysis | null
  threats: ThreatAnalysis[]
  lines: AnalysisLine[]
  depth: number
}

interface AICoachSidebarProps {
  gameState: GameState
  analysis: AnalysisData | null
  isAnalyzing: boolean
  onNewGame?: () => void
  onUndoMove?: () => void
  onResign?: () => void
}

export function generateAnalysis(gameState: GameState): AnalysisData {
  const moveCount = gameState.moveHistory.length
  
  // Calculate material evaluation
  let eval_ = 0
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = gameState.board[row][col]
      if (piece) {
        const values: Record<string, number> = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 }
        const value = values[piece.type]
        eval_ += piece.color === 'w' ? value : -value
      }
    }
  }
  eval_ += (Math.random() - 0.5) * 0.4

  // Generate threats based on game state
  const threats: ThreatAnalysis[] = []
  
  if (gameState.isCheck) {
    threats.push({
      type: 'attack',
      piece: 'King',
      description: `${gameState.turn === 'w' ? 'White' : 'Black'} King is in check!`,
      severity: 'high'
    })
  }

  if (moveCount > 3 && moveCount < 12) {
    const randomThreats: ThreatAnalysis[] = [
      { type: 'attack', piece: 'Knight', description: 'Your Knight on f3 is attacking the e5 pawn', severity: 'medium' },
      { type: 'defense', piece: 'Bishop', description: 'Consider developing your light-squared Bishop', severity: 'low' },
      { type: 'tactical', piece: 'Center', description: 'The center is contested - fight for control', severity: 'medium' },
    ]
    threats.push(randomThreats[Math.floor(Math.random() * randomThreats.length)])
  } else if (moveCount >= 12) {
    const midgameThreats: ThreatAnalysis[] = [
      { type: 'attack', piece: 'Queen', description: 'Look for tactical opportunities on the kingside', severity: 'medium' },
      { type: 'tactical', piece: 'Rook', description: 'Consider doubling rooks on an open file', severity: 'low' },
    ]
    threats.push(midgameThreats[Math.floor(Math.random() * midgameThreats.length)])
  }

  // Generate best move suggestion
  const bestMoves: BestMoveAnalysis[] = [
    {
      move: 'Nf3',
      notation: 'Ng1-f3',
      explanation: 'Develops the knight to its ideal square, controlling the center and preparing kingside castling.',
      continuation: ['Nc6', 'Bb5', 'a6', 'Ba4'],
      advantage: '+0.3'
    },
    {
      move: 'Bc4',
      notation: 'Bf1-c4',
      explanation: 'The Italian Bishop targets the weak f7 square, a classic attacking setup.',
      continuation: ['Nf6', 'Ng5', 'd5', 'exd5'],
      advantage: '+0.2'
    },
    {
      move: 'O-O',
      notation: 'Castles Kingside',
      explanation: 'Securing king safety while connecting the rooks for better coordination.',
      continuation: ['d6', 'c3', 'Bg4', 'h3'],
      advantage: '+0.1'
    },
    {
      move: 'd4',
      notation: 'd2-d4',
      explanation: 'Striking at the center immediately. This leads to open, tactical positions.',
      continuation: ['exd4', 'Nxd4', 'Nf6', 'Nc3'],
      advantage: '='
    }
  ]

  const lines: AnalysisLine[] = [
    { moves: ['Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'], evaluation: eval_ + 0.25, depth: 24 },
    { moves: ['Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5'], evaluation: eval_ + 0.15, depth: 22 },
    { moves: ['d4', 'exd4', 'Nxd4', 'Nf6', 'Nc3', 'Bb4'], evaluation: eval_ - 0.05, depth: 21 },
  ]

  return {
    evaluation: eval_,
    bestMove: moveCount > 0 ? bestMoves[Math.floor(Math.random() * bestMoves.length)] : bestMoves[0],
    threats,
    lines,
    depth: 22 + Math.floor(Math.random() * 4)
  }
}

export function AICoachSidebar({ 
  gameState, 
  analysis,
  isAnalyzing,
  onNewGame,
  onUndoMove,
  onResign
}: AICoachSidebarProps) {

  const formatEvaluation = (eval_: number) => {
    if (Math.abs(eval_) < 0.1) return '0.0'
    if (eval_ > 0) return `+${eval_.toFixed(1)}`
    return eval_.toFixed(1)
  }

  const getEvalBarHeight = (eval_: number) => {
    const clamped = Math.max(-10, Math.min(10, eval_))
    return 50 + (clamped / 10) * 50
  }

  const getThreatIcon = (type: ThreatAnalysis['type']) => {
    switch (type) {
      case 'attack': return <Swords className="h-4 w-4" />
      case 'defense': return <Shield className="h-4 w-4" />
      case 'tactical': return <Eye className="h-4 w-4" />
    }
  }

  const getThreatColor = (severity: ThreatAnalysis['severity']) => {
    switch (severity) {
      case 'high': return 'text-red-400 bg-red-500/10 border-red-500/30'
      case 'medium': return 'text-amber-400 bg-amber-500/10 border-amber-500/30'
      case 'low': return 'text-primary bg-primary/10 border-primary/30'
    }
  }

  return (
    <div className="w-full lg:w-[420px] flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <Cpu className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-sm">AI Coach</h2>
            <p className="text-xs text-muted-foreground">Depth {analysis?.depth || 0}</p>
          </div>
        </div>
        {isAnalyzing && (
          <Badge variant="outline" className="bg-primary/10 border-primary/30 text-primary animate-pulse">
            <Sparkles className="h-3 w-3 mr-1" />
            Analyzing
          </Badge>
        )}
      </div>

      {/* Main Analysis Card - Glassmorphism */}
      <Card className="bg-card/40 backdrop-blur-xl border-border/50 shadow-xl overflow-hidden relative">
        {/* Neon glow effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        
        <CardContent className="p-4 relative">
          <div className="flex gap-4">
            {/* Vertical Evaluation Bar */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-48 bg-secondary/50 rounded-full overflow-hidden relative border border-border/50">
                {/* White side (top) */}
                <div 
                  className="absolute top-0 left-0 right-0 bg-foreground transition-all duration-500 ease-out"
                  style={{ height: `${analysis ? 100 - getEvalBarHeight(analysis.evaluation) : 50}%` }}
                />
                {/* Black side (bottom) - shows by being the background */}
                <div className="absolute inset-0 bg-muted-foreground/20" />
                <div 
                  className="absolute top-0 left-0 right-0 bg-foreground transition-all duration-500 ease-out"
                  style={{ height: `${analysis ? 100 - getEvalBarHeight(analysis.evaluation) : 50}%` }}
                />
                {/* Center line */}
                <div className="absolute top-1/2 left-0 right-0 h-px bg-border" />
              </div>
              <div className={cn(
                "font-mono text-lg font-bold",
                analysis && analysis.evaluation > 0.3 ? "text-foreground" : 
                analysis && analysis.evaluation < -0.3 ? "text-muted-foreground" : "text-muted-foreground"
              )}>
                {analysis ? formatEvaluation(analysis.evaluation) : '0.0'}
              </div>
            </div>

            {/* Analysis Content */}
            <div className="flex-1 space-y-4">
              {/* Current Intent / Threat Detection */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Current Intent</span>
                </div>
                {analysis?.threats && analysis.threats.length > 0 ? (
                  <div className="space-y-2">
                    {analysis.threats.map((threat, i) => (
                      <div key={i} className={cn(
                        "p-2.5 rounded-lg border text-sm",
                        getThreatColor(threat.severity)
                      )}>
                        <div className="flex items-start gap-2">
                          {getThreatIcon(threat.type)}
                          <span>{threat.description}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50 text-sm text-muted-foreground">
                    Position is balanced. Look for ways to improve your pieces.
                  </div>
                )}
              </div>

              <Separator className="bg-border/30" />

              {/* Best Move */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Best Move</span>
                </div>
                {analysis?.bestMove ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1.5 rounded-lg bg-primary/20 border border-primary/40 font-mono font-bold text-primary text-lg">
                        {analysis.bestMove.move}
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">
                        {analysis.bestMove.notation}
                      </span>
                      <Badge variant="outline" className="ml-auto text-xs">
                        {analysis.bestMove.advantage}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {analysis.bestMove.explanation}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                      <ChevronRight className="h-3 w-3" />
                      {analysis.bestMove.continuation.join(' ')}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    Make your first move to see analysis.
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Engine Lines */}
      <Card className="bg-card/40 backdrop-blur-xl border-border/50">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Cpu className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Engine Lines</span>
          </div>
          <div className="space-y-2">
            {(analysis?.lines ?? []).map((line, i) => (
              <button
                key={i}
                className="w-full text-left p-2.5 rounded-lg bg-secondary/30 hover:bg-secondary/50 border border-transparent hover:border-primary/30 transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-muted/50 text-xs flex items-center justify-center font-medium">
                      {i + 1}
                    </span>
                    <span className="text-sm font-mono text-primary">
                      {formatEvaluation(line.evaluation)}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    depth {line.depth}
                  </span>
                </div>
                <p className="text-sm font-mono text-muted-foreground truncate pl-7">
                  {line.moves.join(' ')}
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Move History */}
      <Card className="bg-card/40 backdrop-blur-xl border-border/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Move History</span>
            <Badge variant="outline" className="text-xs">
              {Math.ceil(gameState.moveHistory.length / 2)} moves
            </Badge>
          </div>
          <ScrollArea className="h-28">
            <div className="space-y-1 font-mono text-sm">
              {gameState.moveHistory.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No moves yet</p>
              ) : (
                gameState.moveHistory.reduce((acc, move, i) => {
                  const moveNum = Math.floor(i / 2) + 1
                  if (i % 2 === 0) {
                    acc.push(
                      <div key={i} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-muted/30">
                        <span className="w-6 text-muted-foreground text-xs">{moveNum}.</span>
                        <span className="flex-1">{move.notation}</span>
                        {gameState.moveHistory[i + 1] && (
                          <span className="flex-1 text-muted-foreground">
                            {gameState.moveHistory[i + 1].notation}
                          </span>
                        )}
                      </div>
                    )
                  }
                  return acc
                }, [] as React.ReactNode[])
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Control Buttons */}
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          className="flex-1 bg-card/40 backdrop-blur border-border/50 hover:bg-secondary/50 hover:border-primary/30"
          onClick={onUndoMove}
          disabled={gameState.moveHistory.length === 0}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Undo
        </Button>
        <Button 
          variant="outline" 
          className="bg-card/40 backdrop-blur border-border/50 hover:bg-destructive/20 hover:border-destructive/50 hover:text-destructive"
          onClick={onResign}
        >
          <Flag className="h-4 w-4" />
        </Button>
        <Button 
          className="flex-1 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30"
          onClick={onNewGame}
        >
          <Plus className="h-4 w-4 mr-2" />
          New Game
        </Button>
      </div>
    </div>
  )
}
