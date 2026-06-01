import { useState } from "react"

export type Product = {
  barcode: string
  name: string
  picture: string // Base64 data URL
  costPrice: number
  salePrice: number
  qty: number
  updatedAt: number
}

export function useInventory() {
  const [products, setProducts] = useState<Record<string, Product>>(() => {
    try {
      const stored = localStorage.getItem("stockit_inventory")
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  })

  const saveProduct = (product: Product) => {
    setProducts((prev) => {
      const newProducts = { ...prev, [product.barcode]: product }
      localStorage.setItem("stockit_inventory", JSON.stringify(newProducts))
      return newProducts
    })
  }

  const updateStock = (barcode: string, quantityChange: number) => {
    setProducts((prev) => {
      if (!prev[barcode]) return prev
      const updatedProduct: Product = {
        ...prev[barcode],
        qty: Math.max(0, prev[barcode].qty + quantityChange),
        updatedAt: Date.now(),
      }
      const newProducts = { ...prev, [barcode]: updatedProduct }
      localStorage.setItem("stockit_inventory", JSON.stringify(newProducts))
      return newProducts
    })
  }

  const getProduct = (barcode: string): Product | null => products[barcode] || null

  return { products: Object.values(products), getProduct, saveProduct, updateStock }
}
