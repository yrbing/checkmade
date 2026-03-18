// Stockfish Web Worker (UCI)
//
// Usage from client (Next.js):
//   const w = new Worker(new URL("../workers/stockfish.worker.ts", import.meta.url), { type: "module" })
//   w.postMessage({ type: "analyze", fen, depth: 16 })
//   w.onmessage = (e) => console.log(e.data)
//
// Requires: npm i stockfish

/// <reference lib="webworker" />

import Stockfish from "stockfish"

type AnalyzeRequest = {
  type: "analyze"
  fen: string
  depth?: number
  multiPv?: number
}

type StopRequest = { type: "stop" }
type NewGameRequest = { type: "newGame" }

type RequestMessage = AnalyzeRequest | StopRequest | NewGameRequest

export type StockfishWorkerInfo = {
  type: "info"
  depth?: number
  seldepth?: number
  multipv?: number
  nodes?: number
  nps?: number
  time?: number
  // UCI score: positive is better for side to move
  scoreCp?: number
  scoreMate?: number
  pv?: string[]
}

export type StockfishWorkerBestMove = {
  type: "bestmove"
  bestmove: string
  ponder?: string
  lastInfo?: StockfishWorkerInfo
}

export type StockfishWorkerReady = { type: "ready" }
export type StockfishWorkerError = { type: "error"; message: string }

type ResponseMessage =
  | StockfishWorkerReady
  | StockfishWorkerInfo
  | StockfishWorkerBestMove
  | StockfishWorkerError

const ctx: DedicatedWorkerGlobalScope = self as any

// The stockfish npm package exposes a function which returns an engine-like object
// that speaks UCI via postMessage/onmessage.
const engine = Stockfish() as {
  postMessage: (cmd: string) => void
  onmessage: ((ev: { data: string } | string) => void) | null
  addEventListener?: (type: "message", cb: (ev: MessageEvent<string>) => void) => void
}

let isReady = false
let lastInfo: StockfishWorkerInfo | undefined

function send(cmd: string) {
  engine.postMessage(cmd)
}

function post(msg: ResponseMessage) {
  ctx.postMessage(msg)
}

function parseInfo(line: string): StockfishWorkerInfo | null {
  // Example:
  // info depth 16 seldepth 23 multipv 1 score cp 34 nodes 123 nps 456 time 789 pv e2e4 e7e5 ...
  if (!line.startsWith("info ")) return null

  const tokens = line.trim().split(/\s+/)
  const info: StockfishWorkerInfo = { type: "info" }

  const takeNumber = (i: number) => {
    const n = Number(tokens[i])
    return Number.isFinite(n) ? n : undefined
  }

  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === "depth") info.depth = takeNumber(++i)
    else if (t === "seldepth") info.seldepth = takeNumber(++i)
    else if (t === "multipv") info.multipv = takeNumber(++i)
    else if (t === "nodes") info.nodes = takeNumber(++i)
    else if (t === "nps") info.nps = takeNumber(++i)
    else if (t === "time") info.time = takeNumber(++i)
    else if (t === "score") {
      const kind = tokens[++i] // cp | mate
      const value = takeNumber(++i)
      if (kind === "cp") info.scoreCp = value
      if (kind === "mate") info.scoreMate = value
    } else if (t === "pv") {
      info.pv = tokens.slice(i + 1)
      break
    }
  }

  return info
}

function parseBestMove(line: string): { bestmove: string; ponder?: string } | null {
  // bestmove e2e4 ponder e7e5
  if (!line.startsWith("bestmove ")) return null
  const tokens = line.trim().split(/\s+/)
  const bestmove = tokens[1]
  const ponderIdx = tokens.indexOf("ponder")
  const ponder = ponderIdx !== -1 ? tokens[ponderIdx + 1] : undefined
  return { bestmove, ponder }
}

function onEngineLine(raw: string) {
  const line = raw.trim()

  if (line === "readyok") {
    isReady = true
    post({ type: "ready" })
    return
  }

  const info = parseInfo(line)
  if (info) {
    lastInfo = info
    post(info)
    return
  }

  const best = parseBestMove(line)
  if (best) {
    post({ type: "bestmove", ...best, lastInfo })
  }
}

// Bind engine output
if (typeof engine.addEventListener === "function") {
  engine.addEventListener("message", (ev) => onEngineLine(ev.data))
} else {
  engine.onmessage = (ev) => {
    const data = typeof ev === "string" ? ev : ev.data
    onEngineLine(data)
  }
}

// Init UCI
send("uci")
send("isready")

ctx.onmessage = (evt: MessageEvent<RequestMessage>) => {
  const msg = evt.data

  if (!isReady) {
    // We'll still accept messages; stockfish will queue them.
  }

  if (msg.type === "stop") {
    send("stop")
    return
  }

  if (msg.type === "newGame") {
    lastInfo = undefined
    send("stop")
    send("ucinewgame")
    send("isready")
    return
  }

  if (msg.type === "analyze") {
    try {
      lastInfo = undefined
      const depth = msg.depth ?? 16
      const multiPv = msg.multiPv ?? 1

      send("stop")
      send(`setoption name MultiPV value ${multiPv}`)
      send(`position fen ${msg.fen}`)
      send(`go depth ${depth}`)
    } catch (e) {
      post({ type: "error", message: e instanceof Error ? e.message : String(e) })
    }
  }
}

