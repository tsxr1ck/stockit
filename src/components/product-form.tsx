import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ImageCapture } from "@/components/image-capture"
import type { Product } from "@/hooks/useInventory"
import { ArrowLeft, Save } from "lucide-react"

export function ProductForm({
  barcode,
  onSave,
  onBack,
}: {
  barcode: string | null
  onSave: (product: Product) => void
  onBack?: () => void
}) {
  const [name, setName] = useState("")
  const [costPrice, setCostPrice] = useState("")
  const [salePrice, setSalePrice] = useState("")
  const [qty, setQty] = useState("1")
  const [picture, setPicture] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleSave = () => {
    if (!barcode) {
      setError("No barcode provided.")
      return
    }
    if (!name.trim()) {
      setError("Product name is required.")
      return
    }
    if (!costPrice || isNaN(parseFloat(costPrice)) || parseFloat(costPrice) < 0) {
      setError("Valid cost price is required.")
      return
    }
    if (!salePrice || isNaN(parseFloat(salePrice)) || parseFloat(salePrice) < 0) {
      setError("Valid sale price is required.")
      return
    }

    const product: Product = {
      barcode,
      name: name.trim(),
      picture,
      costPrice: parseFloat(costPrice),
      salePrice: parseFloat(salePrice),
      qty: parseInt(qty, 10) || 1,
      updatedAt: Date.now(),
    }

    onSave(product)
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center justify-between px-4 h-14">
          {onBack ? (
            <Button variant="ghost" size="icon" className="rounded-full size-10" onClick={onBack} aria-label="Go back">
              <ArrowLeft className="size-5" />
            </Button>
          ) : (
            <div className="size-10" />
          )}
          <h1 className="text-base font-semibold tracking-tight text-foreground">New Product</h1>
          <Button variant="ghost" size="icon" className="rounded-full size-10" onClick={handleSave} aria-label="Save product">
            <Save className="size-5" />
          </Button>
        </div>
      </header>

      <form
        className="flex-1 overflow-y-auto px-4 py-6 space-y-6"
        onSubmit={(e) => { e.preventDefault(); handleSave() }}
      >
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="barcode">Barcode</Label>
          <Input id="barcode" value={barcode ?? ""} disabled className="font-mono text-muted-foreground" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Product Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Organic Milk"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="costPrice">Cost Price</Label>
            <Input
              id="costPrice"
              type="number"
              step="0.01"
              min="0"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salePrice">Sale Price</Label>
            <Input
              id="salePrice"
              type="number"
              step="0.01"
              min="0"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="qty">Initial Quantity</Label>
          <Input
            id="qty"
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Product Picture</Label>
          <ImageCapture onCapture={setPicture} />
        </div>
      </form>
    </div>
  )
}
