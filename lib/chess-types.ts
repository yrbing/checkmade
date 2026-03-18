export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p'
export type PieceColor = 'w' | 'b'

export interface Piece {
  type: PieceType
  color: PieceColor
}

export interface Square {
  row: number
  col: number
}

export interface Move {
  from: Square
  to: Square
  piece: Piece
  captured?: Piece
  promotion?: PieceType
  notation: string
}

export interface AnalysisLine {
  moves: string[]
  evaluation: number
  depth: number
  mate?: number
}

export interface GameState {
  board: (Piece | null)[][]
  turn: PieceColor
  moveHistory: Move[]
  isCheck: boolean
  isCheckmate: boolean
  isStalemate: boolean
  castlingRights: {
    whiteKingside: boolean
    whiteQueenside: boolean
    blackKingside: boolean
    blackQueenside: boolean
  }
  enPassantTarget: Square | null
}

export const PIECE_SYMBOLS: Record<PieceType, { w: string; b: string }> = {
  k: { w: '♔', b: '♚' },
  q: { w: '♕', b: '♛' },
  r: { w: '♖', b: '♜' },
  b: { w: '♗', b: '♝' },
  n: { w: '♘', b: '♞' },
  p: { w: '♙', b: '♟' },
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1']

export function squareToNotation(square: Square): string {
  return `${FILES[square.col]}${RANKS[square.row]}`
}

export function notationToSquare(notation: string): Square {
  const col = FILES.indexOf(notation[0])
  const row = RANKS.indexOf(notation[1])
  return { row, col }
}

export function getInitialBoard(): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null))
  
  // Black pieces
  board[0] = [
    { type: 'r', color: 'b' },
    { type: 'n', color: 'b' },
    { type: 'b', color: 'b' },
    { type: 'q', color: 'b' },
    { type: 'k', color: 'b' },
    { type: 'b', color: 'b' },
    { type: 'n', color: 'b' },
    { type: 'r', color: 'b' },
  ]
  board[1] = Array(8).fill(null).map(() => ({ type: 'p' as PieceType, color: 'b' as PieceColor }))
  
  // White pieces
  board[6] = Array(8).fill(null).map(() => ({ type: 'p' as PieceType, color: 'w' as PieceColor }))
  board[7] = [
    { type: 'r', color: 'w' },
    { type: 'n', color: 'w' },
    { type: 'b', color: 'w' },
    { type: 'q', color: 'w' },
    { type: 'k', color: 'w' },
    { type: 'b', color: 'w' },
    { type: 'n', color: 'w' },
    { type: 'r', color: 'w' },
  ]
  
  return board
}
