import { describe, test, expect, beforeEach } from "bun:test"

// Polyfill for localStorage in bun test
const store = new Map<string, string>()
const mockLocalStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v) },
  removeItem: (k: string) => { store.delete(k) },
  clear: () => { store.clear() },
  get length() { return store.size },
  key: (i: number) => [...store.keys()][i] ?? null,
}
Object.defineProperty(globalThis, "localStorage", { value: mockLocalStorage, writable: true })

// Product type mirroring src/hooks/useInventory.ts
type Product = {
  barcode: string
  name: string
  picture: string
  costPrice: number
  salePrice: number
  qty: number
  updatedAt: number
}

beforeEach(() => {
  localStorage.clear()
})

function upsertProduct(
  products: Record<string, Product>,
  product: Product,
): Record<string, Product> {
  const next = { ...products, [product.barcode]: product }
  localStorage.setItem("stockit_inventory", JSON.stringify(next))
  return next
}

function updateStockQty(
  products: Record<string, Product>,
  barcode: string,
  change: number,
): Record<string, Product> {
  const existing = products[barcode]
  if (!existing) return products

  const updated: Product = {
    ...existing,
    qty: Math.max(0, existing.qty + change),
    updatedAt: Date.now(),
  }
  return upsertProduct(products, updated)
}

function loadProducts(): Record<string, Product> {
  try {
    const stored = localStorage.getItem("stockit_inventory")
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

describe("Inventory logic", () => {
  const baseProduct: Product = {
    barcode: "123",
    name: "Test Item",
    picture: "",
    costPrice: 5.0,
    salePrice: 9.99,
    qty: 10,
    updatedAt: Date.now(),
  }

  test("loadProducts returns empty object for no data", () => {
    expect(loadProducts()).toEqual({})
  })

  test("loadProducts handles corrupt JSON", () => {
    localStorage.setItem("stockit_inventory", "{{{")
    expect(loadProducts()).toEqual({})
  })

  test("upsertProduct adds a product", () => {
    const products = upsertProduct({}, baseProduct)
    expect(products["123"].name).toBe("Test Item")
    expect(localStorage.getItem("stockit_inventory")).toBeTruthy()
  })

  test("upsertProduct updates existing product", () => {
    const p1 = upsertProduct({}, { ...baseProduct, name: "V1" })
    const p2 = upsertProduct(p1, { ...baseProduct, name: "V2" })
    expect(p2["123"].name).toBe("V2")
    expect(Object.keys(p2)).toHaveLength(1)
  })

  test("updateStockQty increments", () => {
    const p = upsertProduct({}, { ...baseProduct, qty: 5 })
    const updated = updateStockQty(p, "123", 3)
    expect(updated["123"].qty).toBe(8)
  })

  test("updateStockQty decrements", () => {
    const p = upsertProduct({}, { ...baseProduct, qty: 5 })
    const updated = updateStockQty(p, "123", -2)
    expect(updated["123"].qty).toBe(3)
  })

  test("updateStockQty clamps to zero", () => {
    const p = upsertProduct({}, { ...baseProduct, qty: 2 })
    const updated = updateStockQty(p, "123", -10)
    expect(updated["123"].qty).toBe(0)
  })

  test("updateStockQty returns unchanged for unknown barcode", () => {
    const p = upsertProduct({}, { ...baseProduct, qty: 5 })
    const updated = updateStockQty(p, "nope", 1)
    expect(updated).toBe(p) // same reference
  })

  test("multiple upserts preserve all products", () => {
    let products: Record<string, Product> = {}
    products = upsertProduct(products, { ...baseProduct, barcode: "a", name: "A" })
    products = upsertProduct(products, { ...baseProduct, barcode: "b", name: "B" })
    products = upsertProduct(products, { ...baseProduct, barcode: "c", name: "C" })
    expect(Object.keys(products)).toHaveLength(3)
    expect(products["a"]).toBeTruthy()
    expect(products["b"]).toBeTruthy()
    expect(products["c"]).toBeTruthy()
  })

  test("loadProducts roundtrips upsertProduct data", () => {
    upsertProduct({}, { ...baseProduct, barcode: "xyz", name: "XYZ" })
    const loaded = loadProducts()
    expect(loaded["xyz"].name).toBe("XYZ")
    expect(loaded["xyz"].qty).toBe(10)
  })

  test("updateStockQty updates updatedAt timestamp", () => {
    const p = upsertProduct({}, baseProduct)
    const beforeUpdate = p["123"].updatedAt
    const updated = updateStockQty(p, "123", 1)
    expect(updated["123"].updatedAt).toBeGreaterThanOrEqual(beforeUpdate)
  })
})
