declare module "stockfish" {
  export type StockfishEngine = {
    postMessage: (cmd: string) => void
    onmessage: ((ev: { data: string } | string) => void) | null
    addEventListener?: (type: "message", cb: (ev: MessageEvent<string>) => void) => void
  }

  const createEngine: () => StockfishEngine
  export default createEngine
}

