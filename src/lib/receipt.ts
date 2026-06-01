import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

export type CartItem = {
  barcode: string
  name: string
  price: number
  qty: number
}

export function downloadReceipt(
  cart: CartItem[],
  subtotal: number,
  iva: number,
  total: number,
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [80, 200],
  })

  const W = 80
  const M = 5 // margin
  const now = new Date()

  // ── Header ──
  doc.setFontSize(13)
  doc.setFont("helvetica", "bold")
  doc.text("StockIt", W / 2, 14, { align: "center" })

  doc.setFontSize(8)
  doc.setFont("helvetica", "normal")
  doc.text("Guaymas, Sonora", W / 2, 19, { align: "center" })
  doc.text(
    `${now.toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}  ${now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`,
    W / 2,
    24,
    { align: "center" },
  )
  doc.line(M, 28, W - M, 28)

  // ── Items table ──
  const rows = cart.map((item) => [
    `${item.qty}  ${item.name}`,
    `$${(item.price * item.qty).toFixed(2)}`,
  ])

  autoTable(doc, {
    startY: 32,
    margin: { left: M, right: M },
    theme: "plain",
    styles: { fontSize: 8, cellPadding: 1 },
    columnStyles: {
      0: { cellWidth: 45 },
      1: { cellWidth: 25, halign: "right" },
    },
    body: rows,
  })

  const fy = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4

  // ── Totals ──
  doc.line(M, fy, W - M, fy)

  doc.setFontSize(8)
  doc.setFont("helvetica", "normal")

  doc.text("Subtotal:", M + 2, fy + 6)
  doc.text(`$${subtotal.toFixed(2)}`, W - M, fy + 6, { align: "right" })

  doc.text("IVA (16%):", M + 2, fy + 12)
  doc.text(`$${iva.toFixed(2)}`, W - M, fy + 12, { align: "right" })

  doc.line(M, fy + 16, W - M, fy + 16)

  doc.setFontSize(11)
  doc.setFont("helvetica", "bold")
  doc.text("TOTAL:", M + 2, fy + 23)
  doc.text(`$${total.toFixed(2)}`, W - M, fy + 23, { align: "right" })

  // ── Footer ──
  doc.setFontSize(7)
  doc.setFont("helvetica", "normal")
  doc.line(M, fy + 30, W - M, fy + 30)
  doc.text("Gracias por su compra", W / 2, fy + 35, { align: "center" })
  doc.text("Este recibo no es una factura fiscal (CFDI)", W / 2, fy + 40, { align: "center" })

  doc.save(`recibo-${Date.now()}.pdf`)
}
