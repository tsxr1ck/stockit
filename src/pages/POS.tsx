import { useState, useRef, useEffect, useCallback } from "react"
import { POSScanner } from "@/components/pos-scanner"
import { useInventory } from "@/hooks/useInventory"
import { Button } from "@/components/ui/button"
import { downloadReceipt, type CartItem } from "@/lib/receipt"
import { ShoppingCart, Trash2, Plus, Minus, Receipt } from "lucide-react"

export default function POS() {
  const { getProduct, updateStock } = useInventory()
  const [cart, setCart] = useState<CartItem[]>([])
  const [lastScan, setLastScan] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const showError = useCallback((msg: string) => {
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
    setErrorMsg(msg)
    errorTimeoutRef.current = setTimeout(() => setErrorMsg(null), 2500)
  }, [])

  useEffect(() => {
    return () => {
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
    }
  }, [])

  const handleScan = useCallback(
    (value: string) => {
      // Debounce duplicate immediate re-scans of the same barcode
      if (value === lastScan) return
      setLastScan(value)

      const product = getProduct(value)

      if (!product) {
        showError("Producto no encontrado")
        return
      }

      if (product.qty <= 0) {
        showError(`Sin inventario: ${product.name}`)
        return
      }

      setCart((prev) => {
        const existing = prev.find((item) => item.barcode === product.barcode)
        if (existing) {
          if (existing.qty >= product.qty) {
            showError(`Inventario insuficiente: ${product.name}`)
            return prev
          }
          return prev.map((item) =>
            item.barcode === product.barcode ? { ...item, qty: item.qty + 1 } : item,
          )
        }
        return [
          ...prev,
          { barcode: product.barcode, name: product.name, price: product.salePrice, qty: 1 },
        ]
      })
    },
    [getProduct, showError, lastScan],
  )

  const updateCartQty = (barcode: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.barcode !== barcode) return item
        const newQty = item.qty + delta
        if (newQty <= 0) return item
        return { ...item, qty: newQty }
      }),
    )
  }

  const removeFromCart = (barcode: string) => {
    setCart((prev) => prev.filter((item) => item.barcode !== barcode))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const iva = subtotal * 0.16
  const total = subtotal + iva

  const handleCheckout = () => {
    if (cart.length === 0) return

    cart.forEach((item) => {
      updateStock(item.barcode, -item.qty)
    })

    downloadReceipt(cart, subtotal, iva, total)
    setCart([])
    setLastScan(null)
    showError("¡Venta completa! Recibo descargado.")
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* LEFT: Always-scanning scanner */}
      <div className="w-full md:w-1/2 p-4 flex flex-col border-r border-border">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <ShoppingCart className="size-6 text-primary" /> Punto de Venta
        </h2>

        {errorMsg && (
          <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-2 rounded-lg mb-4 text-center font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 rounded-2xl overflow-hidden bg-black/5 flex items-center justify-center min-h-[40vh] md:min-h-0">
          <POSScanner onScan={handleScan} />
        </div>
      </div>

      {/* RIGHT: Cart */}
      <div className="w-full md:w-1/2 flex flex-col bg-muted/20">
        <div className="p-4 border-b border-border bg-card flex items-center justify-between">
          <h3 className="font-semibold text-lg">
            Orden {cart.length > 0 && <span className="text-muted-foreground">({cart.length})</span>}
          </h3>
          {cart.length > 0 && (
            <Button variant="ghost" size="sm" className="text-muted-foreground text-xs" onClick={() => setCart([])}>
              Vaciar
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <ShoppingCart className="size-12 mb-3" />
              <p className="text-sm">Escanea productos para agregar</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.barcode}
                className="flex items-center justify-between bg-card p-3 rounded-xl border shadow-sm"
              >
                <div className="flex-1 min-w-0 mr-2">
                  <p className="font-medium text-sm leading-none mb-1 truncate">{item.name}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-muted rounded-lg">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Quitar uno"
                        onClick={() => updateCartQty(item.barcode, -1)}
                      >
                        <Minus className="size-3" />
                      </Button>
                      <span className="w-5 text-center text-sm font-medium tabular-nums">{item.qty}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Agregar uno"
                        onClick={() => updateCartQty(item.barcode, 1)}
                      >
                        <Plus className="size-3" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      aria-label="Quitar producto"
                      onClick={() => removeFromCart(item.barcode)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="font-semibold text-sm tabular-nums shrink-0">
                  ${(item.price * item.qty).toFixed(2)}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Checkout */}
        <div className="p-6 bg-card border-t border-border">
          <div className="space-y-1.5 mb-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>IVA (16%)</span>
              <span className="tabular-nums">${iva.toFixed(2)}</span>
            </div>
          </div>
          <div className="flex justify-between items-center mb-4 text-xl font-bold">
            <span>Total</span>
            <span className="text-primary tabular-nums">${total.toFixed(2)}</span>
          </div>
          <Button
            size="lg"
            className="w-full h-14 text-lg rounded-xl gap-2"
            disabled={cart.length === 0}
            onClick={handleCheckout}
          >
            <Receipt className="size-5" />
            Cobrar & Imprimir Recibo
          </Button>
        </div>
      </div>
    </div>
  )
}
