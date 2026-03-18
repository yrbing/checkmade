import { 
  Piece, 
  Square, 
  Move, 
  GameState, 
  PieceColor, 
  getInitialBoard,
  squareToNotation,
  PieceType
} from './chess-types'

export function createInitialGameState(): GameState {
  return {
    board: getInitialBoard(),
    turn: 'w',
    moveHistory: [],
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    castlingRights: {
      whiteKingside: true,
      whiteQueenside: true,
      blackKingside: true,
      blackQueenside: true,
    },
    enPassantTarget: null,
  }
}

function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8
}

function findKing(board: (Piece | null)[][], color: PieceColor): Square | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col]
      if (piece && piece.type === 'k' && piece.color === color) {
        return { row, col }
      }
    }
  }
  return null
}

function isSquareAttacked(
  board: (Piece | null)[][],
  square: Square,
  byColor: PieceColor
): boolean {
  // Check for pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1
  const pawnAttacks = [
    { row: square.row + pawnDir, col: square.col - 1 },
    { row: square.row + pawnDir, col: square.col + 1 },
  ]
  for (const pos of pawnAttacks) {
    if (isInBounds(pos.row, pos.col)) {
      const piece = board[pos.row][pos.col]
      if (piece && piece.type === 'p' && piece.color === byColor) {
        return true
      }
    }
  }

  // Check for knight attacks
  const knightMoves = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ]
  for (const [dr, dc] of knightMoves) {
    const row = square.row + dr
    const col = square.col + dc
    if (isInBounds(row, col)) {
      const piece = board[row][col]
      if (piece && piece.type === 'n' && piece.color === byColor) {
        return true
      }
    }
  }

  // Check for king attacks
  const kingMoves = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1],
  ]
  for (const [dr, dc] of kingMoves) {
    const row = square.row + dr
    const col = square.col + dc
    if (isInBounds(row, col)) {
      const piece = board[row][col]
      if (piece && piece.type === 'k' && piece.color === byColor) {
        return true
      }
    }
  }

  // Check for sliding pieces (rook, bishop, queen)
  const directions = {
    rook: [[0, 1], [0, -1], [1, 0], [-1, 0]],
    bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  }

  for (const [dr, dc] of directions.rook) {
    let row = square.row + dr
    let col = square.col + dc
    while (isInBounds(row, col)) {
      const piece = board[row][col]
      if (piece) {
        if (piece.color === byColor && (piece.type === 'r' || piece.type === 'q')) {
          return true
        }
        break
      }
      row += dr
      col += dc
    }
  }

  for (const [dr, dc] of directions.bishop) {
    let row = square.row + dr
    let col = square.col + dc
    while (isInBounds(row, col)) {
      const piece = board[row][col]
      if (piece) {
        if (piece.color === byColor && (piece.type === 'b' || piece.type === 'q')) {
          return true
        }
        break
      }
      row += dr
      col += dc
    }
  }

  return false
}

export function isKingInCheck(board: (Piece | null)[][], color: PieceColor): boolean {
  const kingPos = findKing(board, color)
  if (!kingPos) return false
  const opponentColor = color === 'w' ? 'b' : 'w'
  return isSquareAttacked(board, kingPos, opponentColor)
}

export function getValidMoves(
  state: GameState,
  from: Square
): Square[] {
  const piece = state.board[from.row][from.col]
  if (!piece || piece.color !== state.turn) return []

  const moves: Square[] = []
  const { board } = state

  const addMoveIfValid = (to: Square) => {
    // Simulate the move and check if king is in check
    const newBoard = board.map(row => [...row])
    newBoard[to.row][to.col] = newBoard[from.row][from.col]
    newBoard[from.row][from.col] = null
    
    if (!isKingInCheck(newBoard, piece.color)) {
      moves.push(to)
    }
  }

  const addSlidingMoves = (directions: number[][]) => {
    for (const [dr, dc] of directions) {
      let row = from.row + dr
      let col = from.col + dc
      while (isInBounds(row, col)) {
        const target = board[row][col]
        if (!target) {
          addMoveIfValid({ row, col })
        } else if (target.color !== piece.color) {
          addMoveIfValid({ row, col })
          break
        } else {
          break
        }
        row += dr
        col += dc
      }
    }
  }

  switch (piece.type) {
    case 'p': {
      const direction = piece.color === 'w' ? -1 : 1
      const startRow = piece.color === 'w' ? 6 : 1

      // Forward move
      const oneStep = { row: from.row + direction, col: from.col }
      if (isInBounds(oneStep.row, oneStep.col) && !board[oneStep.row][oneStep.col]) {
        addMoveIfValid(oneStep)
        
        // Double move from starting position
        if (from.row === startRow) {
          const twoStep = { row: from.row + 2 * direction, col: from.col }
          if (!board[twoStep.row][twoStep.col]) {
            addMoveIfValid(twoStep)
          }
        }
      }

      // Captures
      for (const dc of [-1, 1]) {
        const captureSquare = { row: from.row + direction, col: from.col + dc }
        if (isInBounds(captureSquare.row, captureSquare.col)) {
          const target = board[captureSquare.row][captureSquare.col]
          if (target && target.color !== piece.color) {
            addMoveIfValid(captureSquare)
          }
          // En passant
          if (state.enPassantTarget && 
              state.enPassantTarget.row === captureSquare.row && 
              state.enPassantTarget.col === captureSquare.col) {
            addMoveIfValid(captureSquare)
          }
        }
      }
      break
    }

    case 'n': {
      const knightMoves = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ]
      for (const [dr, dc] of knightMoves) {
        const to = { row: from.row + dr, col: from.col + dc }
        if (isInBounds(to.row, to.col)) {
          const target = board[to.row][to.col]
          if (!target || target.color !== piece.color) {
            addMoveIfValid(to)
          }
        }
      }
      break
    }

    case 'b':
      addSlidingMoves([[1, 1], [1, -1], [-1, 1], [-1, -1]])
      break

    case 'r':
      addSlidingMoves([[0, 1], [0, -1], [1, 0], [-1, 0]])
      break

    case 'q':
      addSlidingMoves([
        [0, 1], [0, -1], [1, 0], [-1, 0],
        [1, 1], [1, -1], [-1, 1], [-1, -1],
      ])
      break

    case 'k': {
      const kingMoves = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1], [0, 1],
        [1, -1], [1, 0], [1, 1],
      ]
      for (const [dr, dc] of kingMoves) {
        const to = { row: from.row + dr, col: from.col + dc }
        if (isInBounds(to.row, to.col)) {
          const target = board[to.row][to.col]
          if (!target || target.color !== piece.color) {
            addMoveIfValid(to)
          }
        }
      }

      // Castling
      const row = piece.color === 'w' ? 7 : 0
      const opponentColor = piece.color === 'w' ? 'b' : 'w'
      
      if (!isKingInCheck(board, piece.color)) {
        // Kingside
        const kingsideRights = piece.color === 'w' 
          ? state.castlingRights.whiteKingside 
          : state.castlingRights.blackKingside
        if (kingsideRights &&
            !board[row][5] && !board[row][6] &&
            !isSquareAttacked(board, { row, col: 5 }, opponentColor) &&
            !isSquareAttacked(board, { row, col: 6 }, opponentColor)) {
          moves.push({ row, col: 6 })
        }

        // Queenside
        const queensideRights = piece.color === 'w'
          ? state.castlingRights.whiteQueenside
          : state.castlingRights.blackQueenside
        if (queensideRights &&
            !board[row][1] && !board[row][2] && !board[row][3] &&
            !isSquareAttacked(board, { row, col: 2 }, opponentColor) &&
            !isSquareAttacked(board, { row, col: 3 }, opponentColor)) {
          moves.push({ row, col: 2 })
        }
      }
      break
    }
  }

  return moves
}

export function makeMove(state: GameState, from: Square, to: Square): GameState {
  const piece = state.board[from.row][from.col]
  if (!piece) return state

  const newBoard = state.board.map(row => [...row])
  const captured = newBoard[to.row][to.col]
  
  // Handle en passant capture
  let enPassantCapture = false
  if (piece.type === 'p' && state.enPassantTarget &&
      to.row === state.enPassantTarget.row && to.col === state.enPassantTarget.col) {
    const capturedPawnRow = piece.color === 'w' ? to.row + 1 : to.row - 1
    newBoard[capturedPawnRow][to.col] = null
    enPassantCapture = true
  }

  // Handle castling
  if (piece.type === 'k' && Math.abs(to.col - from.col) === 2) {
    if (to.col === 6) { // Kingside
      newBoard[to.row][5] = newBoard[to.row][7]
      newBoard[to.row][7] = null
    } else if (to.col === 2) { // Queenside
      newBoard[to.row][3] = newBoard[to.row][0]
      newBoard[to.row][0] = null
    }
  }

  // Handle pawn promotion (auto-promote to queen for now)
  let promotedPiece = piece
  if (piece.type === 'p' && (to.row === 0 || to.row === 7)) {
    promotedPiece = { type: 'q' as PieceType, color: piece.color }
  }

  newBoard[to.row][to.col] = promotedPiece
  newBoard[from.row][from.col] = null

  // Update en passant target
  let enPassantTarget: Square | null = null
  if (piece.type === 'p' && Math.abs(to.row - from.row) === 2) {
    enPassantTarget = {
      row: (from.row + to.row) / 2,
      col: from.col,
    }
  }

  // Update castling rights
  const newCastlingRights = { ...state.castlingRights }
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      newCastlingRights.whiteKingside = false
      newCastlingRights.whiteQueenside = false
    } else {
      newCastlingRights.blackKingside = false
      newCastlingRights.blackQueenside = false
    }
  }
  if (piece.type === 'r') {
    if (from.row === 7 && from.col === 0) newCastlingRights.whiteQueenside = false
    if (from.row === 7 && from.col === 7) newCastlingRights.whiteKingside = false
    if (from.row === 0 && from.col === 0) newCastlingRights.blackQueenside = false
    if (from.row === 0 && from.col === 7) newCastlingRights.blackKingside = false
  }

  // Create move notation
  let notation = ''
  if (piece.type === 'k' && Math.abs(to.col - from.col) === 2) {
    notation = to.col === 6 ? 'O-O' : 'O-O-O'
  } else {
    if (piece.type !== 'p') {
      notation += piece.type.toUpperCase()
    }
    if (captured || enPassantCapture) {
      if (piece.type === 'p') {
        notation += squareToNotation(from)[0]
      }
      notation += 'x'
    }
    notation += squareToNotation(to)
    if (promotedPiece !== piece) {
      notation += '=' + promotedPiece.type.toUpperCase()
    }
  }

  const move: Move = {
    from,
    to,
    piece,
    captured: captured || undefined,
    notation,
  }

  const nextTurn = state.turn === 'w' ? 'b' : 'w'
  const isCheck = isKingInCheck(newBoard, nextTurn)

  // Check for checkmate or stalemate
  let hasValidMoves = false
  outer: for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = newBoard[row][col]
      if (p && p.color === nextTurn) {
        const tempState: GameState = {
          ...state,
          board: newBoard,
          turn: nextTurn,
          castlingRights: newCastlingRights,
          enPassantTarget,
        }
        const moves = getValidMoves(tempState, { row, col })
        if (moves.length > 0) {
          hasValidMoves = true
          break outer
        }
      }
    }
  }

  if (isCheck) {
    notation += hasValidMoves ? '+' : '#'
  }

  return {
    board: newBoard,
    turn: nextTurn,
    moveHistory: [...state.moveHistory, { ...move, notation }],
    isCheck,
    isCheckmate: isCheck && !hasValidMoves,
    isStalemate: !isCheck && !hasValidMoves,
    castlingRights: newCastlingRights,
    enPassantTarget,
  }
}

export function hasAnyValidMoves(state: GameState): boolean {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col]
      if (piece && piece.color === state.turn) {
        const moves = getValidMoves(state, { row, col })
        if (moves.length > 0) return true
      }
    }
  }
  return false
}
