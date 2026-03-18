"use client"

import { useEffect, useMemo, useRef, useState } from "react"

type StockfishInfo = {
  depth?: number
  multipv?: number
  scoreCp?: number
  scoreMate?: number
  pv?: string[]
}

function parseInfo(line: string): StockfishInfo | null {
  if (!line.startsWith("info ")) return null
  const tokens = line.trim().split(/\s+/)
  const info: StockfishInfo = {}

  const takeNumber = (i: number) => {
    const n = Number(tokens[i])
    return Number.isFinite(n) ? n : undefined
  }

  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === "depth") info.depth = takeNumber(++i)
    else if (t === "multipv") info.multipv = takeNumber(++i)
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
  if (!line.startsWith("bestmove ")) return null
  const tokens = line.trim().split(/\s+/)
  const bestmove = tokens[1]
  const ponderIdx = tokens.indexOf("ponder")
  const ponder = ponderIdx !== -1 ? tokens[ponderIdx + 1] : undefined
  return { bestmove, ponder }
}

export type UseStockfishOptions = {
  depth?: number
  multiPv?: number
  debounceMs?: number
}

export function useStockfish(
  fen: string | null | undefined,
  options: UseStockfishOptions = {}
) {
  const { depth = 16, multiPv = 1, debounceMs = 150 } = options

  const workerRef = useRef<Worker | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastFenRef = useRef<string | null>(null)
  const lastInfoRef = useRef<StockfishInfo | null>(null)

  const [isReady, setIsReady] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [bestmove, setBestmove] = useState<string | null>(null)
  const [cp, setCp] = useState<number | null>(null)
  const [mate, setMate] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const stableOptions = useMemo(
    () => ({ depth, multiPv, debounceMs }),
    [depth, multiPv, debounceMs]
  )

  useEffect(() => {
    // Run the official Stockfish engine script *as the Worker*.
    // We provide the wasm URL via hash: "#<wasmUrl>,worker"
    const jsUrl = new URL("stockfish/bin/stockfish-18-lite-single.js", import.meta.url)
    const wasmUrl = new URL("stockfish/bin/stockfish-18-lite-single.wasm", import.meta.url)
    const workerUrl = `${jsUrl.toString()}#${encodeURIComponent(wasmUrl.toString())},worker`

    const w = new Worker(workerUrl)
    workerRef.current = w

    const send = (cmd: string) => w.postMessage(cmd)

    w.onmessage = (evt: MessageEvent<string>) => {
      const line = String(evt.data ?? "").trim()
      if (!line) return

      if (line === "readyok") {
        setIsReady(true)
        setError(null)
        return
      }

      const info = parseInfo(line)
      if (info) {
        lastInfoRef.current = info
        if (typeof info.scoreCp === "number") setCp(info.scoreCp)
        if (typeof info.scoreMate === "number") setMate(info.scoreMate)
        return
      }

      const best = parseBestMove(line)
      if (best) {
        setBestmove(best.bestmove)
        const last = lastInfoRef.current
        if (last && typeof last.scoreCp === "number") setCp(last.scoreCp)
        if (last && typeof last.scoreMate === "number") setMate(last.scoreMate)
        setIsAnalyzing(false)
      }
    }

    // Init UCI
    send("uci")
    send("isready")

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      try {
        w.postMessage("stop")
      } catch {
        // ignore
      }
      w.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    const w = workerRef.current
    if (!w) return

    const fenValue = fen?.trim() || null
    if (!fenValue) return
    if (fenValue === lastFenRef.current) return

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      lastFenRef.current = fenValue
      setIsAnalyzing(true)
      setError(null)
      setBestmove(null)
      lastInfoRef.current = null

      w.postMessage("stop")
      w.postMessage(`setoption name MultiPV value ${stableOptions.multiPv}`)
      w.postMessage(`position fen ${fenValue}`)
      w.postMessage(`go depth ${stableOptions.depth}`)
    }, stableOptions.debounceMs)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [fen, stableOptions])

  const stop = () => {
    const w = workerRef.current
    if (!w) return
    w.postMessage("stop")
    setIsAnalyzing(false)
  }

  const newGame = () => {
    const w = workerRef.current
    if (!w) return
    w.postMessage("stop")
    w.postMessage("ucinewgame")
    w.postMessage("isready")
    setBestmove(null)
    setCp(null)
    setMate(null)
    setIsAnalyzing(false)
  }

  return { isReady, isAnalyzing, bestmove, cp, mate, error, stop, newGame }
}

