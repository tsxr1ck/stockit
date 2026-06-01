import { useInventory } from "@/hooks/useInventory"
import { Package } from "lucide-react"

export default function Inventory() {
  const { products } = useInventory()

  return (
    <div className="min-h-screen bg-background p-4 pb-20">
      <h1 className="text-2xl font-bold mb-6">Current Stock</h1>

      {products.length === 0 ? (
        <div className="text-center text-muted-foreground mt-20">
          <Package className="size-12 mx-auto mb-4 opacity-20" />
          <p>No products yet. Scan something to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {products.map((product) => (
            <div
              key={product.barcode}
              className="bg-card border rounded-2xl overflow-hidden shadow-sm flex flex-col"
            >
              <div className="aspect-square bg-muted relative">
                {product.picture ? (
                  <img
                    src={product.picture}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="size-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground" />
                )}
              </div>
              <div className="p-3">
                <h3 className="font-semibold text-sm truncate">{product.name}</h3>
                <p className="text-xs text-muted-foreground font-mono mt-1">{product.barcode}</p>

                <div className="mt-3 flex items-center justify-between">
                  <div className="text-sm font-medium text-green-600">
                    ${product.salePrice.toFixed(2)}
                  </div>
                  <div className="text-xs font-semibold bg-secondary px-2 py-1 rounded-md">
                    Qty: {product.qty}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
