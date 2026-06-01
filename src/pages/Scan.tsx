import { useState, useCallback, useRef, useEffect } from "react"
import { BarcodeScanner, type BarcodeResult } from "@/components/barcode-scanner"
import { ProductForm } from "@/components/product-form"
import { useInventory } from "@/hooks/useInventory"
import type { Product } from "@/hooks/useInventory"
import { Button } from "@/components/ui/button"
import { History, Trash2, Package, ChevronRight, ScanLine, Barcode, CheckCircle2 } from "lucide-react"

export default function Scan() {
  const { getProduct, updateStock, saveProduct } = useInventory()
  const [history, setHistory] = useState<BarcodeResult[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [scannedCode, setScannedCode] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const showToast = (message: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    setToast(message)
    toastTimeoutRef.current = setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    }
  }, [])

  const handleScan = useCallback(
    (result: BarcodeResult) => {
      setHistory((prev) => [result, ...prev].slice(0, 50))

      const existingProduct = getProduct(result.value)

      if (existingProduct) {
        updateStock(result.value, 1)
        showToast(`+1 ${existingProduct.name} — Qty: ${existingProduct.qty + 1}`)
      } else {
        setScannedCode(result.value)
        setShowForm(true)
      }
    },
    [getProduct, updateStock],
  )

  const handleSave = (product: Product) => {
    saveProduct(product)
    setShowForm(false)
    setScannedCode(null)
    showToast(`Saved: ${product.name}`)
  }

  const handleBack = () => {
    setShowForm(false)
    setScannedCode(null)
  }

  const clearHistory = () => setHistory([])

  if (showForm) {
    return (
      <ProductForm
        barcode={scannedCode}
        onSave={handleSave}
        onBack={handleBack}
      />
    )
  }

  if (showHistory) {
    return (
      <div className="min-h-dvh bg-background">
        <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border">
          <div className="flex items-center justify-between px-4 h-14">
            <Button variant="ghost" size="icon" className="rounded-full size-10" onClick={() => setShowHistory(false)}>
              <ScanLine className="size-5" />
            </Button>
            <h1 className="text-base font-semibold tracking-tight text-foreground">History</h1>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full size-10 text-muted-foreground hover:text-destructive"
              onClick={clearHistory}
              disabled={history.length === 0}
            >
              <Trash2 className="size-5" />
            </Button>
          </div>
        </header>

        <div className="px-4 pt-2 pb-8 space-y-2">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
              <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                <ScanLine className="size-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">No scans yet</p>
                <p className="text-xs text-muted-foreground mt-1">Scan a barcode to see it here</p>
              </div>
              <Button variant="outline" className="rounded-full mt-2" onClick={() => setShowHistory(false)}>
                Scan a Barcode
              </Button>
            </div>
          ) : (
            history.map((item, i) => (
              <div
                key={`${item.timestamp}-${i}`}
                className="flex items-center gap-4 p-4 rounded-2xl border bg-card text-card-foreground shadow-sm transition-all active:scale-[0.99]"
              >
                <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Package className="size-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.value}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-muted-foreground">{item.format}</span>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              </div>
            ))
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      {/* Success toast */}
      {toast && (
        <div className="absolute top-4 inset-x-4 z-50 mx-auto max-w-sm">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 shadow-lg backdrop-blur-xl">
            <CheckCircle2 className="size-5 text-emerald-500 shrink-0" />
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{toast}</p>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Barcode className="size-4 text-primary" />
            </div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">StockIt</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full size-10"
            onClick={() => setShowHistory(true)}
            disabled={history.length === 0}
          >
            <History className="size-5" />
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex items-center justify-center px-4 py-6">
          <div className="w-full max-w-md mx-auto">
            <BarcodeScanner onScan={handleScan} />
          </div>
        </div>
      </div>
    </div>
  )
}
