import { useState, useRef } from "react"
import { Scanner } from "@yudiel/react-qr-scanner"
import type { IDetectedBarcode } from "@yudiel/react-qr-scanner"
import type { BarcodeFormat } from "barcode-detector"
import type { IScannerError } from "@yudiel/react-qr-scanner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Camera, Copy, ScanLine, X, Sparkles, RotateCcw, ShieldAlert } from "lucide-react"

export type BarcodeResult = {
  value: string
  format: string
  timestamp: number
}

type ParsedBarcode = {
  formatted: string
  label: string
  type: "gtin" | "url" | "email" | "phone" | "text" | "other"
  metadata: { label: string; value: string }[]
}

const COUNTRY_PREFIXES: Record<string, string> = {
  "00": "USA/Canada", "01": "USA/Canada", "02": "USA/Canada", "03": "USA/Canada",
  "04": "USA/Canada", "05": "USA/Canada", "06": "USA/Canada", "07": "USA/Canada",
  "08": "USA/Canada", "09": "USA/Canada", "10": "USA/Canada", "11": "USA/Canada",
  "12": "USA/Canada", "13": "USA/Canada",
  "20": "In-Store", "21": "In-Store", "22": "In-Store", "23": "In-Store",
  "24": "In-Store", "25": "In-Store", "26": "In-Store", "27": "In-Store",
  "28": "In-Store", "29": "In-Store",
  "30": "France", "31": "France", "32": "France", "33": "France",
  "34": "France", "35": "France", "36": "France", "37": "France",
  "40": "Germany", "41": "Germany", "42": "Germany", "43": "Germany",
  "44": "Germany", "45": "Germany", "46": "Germany", "47": "Germany",
  "48": "Germany", "49": "Germany",
  "50": "UK", "54": "Belgium/Luxembourg", "57": "Denmark",
  "64": "Finland", "70": "Norway", "73": "Sweden", "76": "Switzerland",
  "80": "Italy", "81": "Italy", "82": "Italy", "83": "Italy",
  "84": "Spain", "85": "Spain", "86": "Turkey", "87": "Netherlands",
  "88": "South Korea", "89": "South Korea", "90": "Austria", "91": "Austria",
  "93": "Australia", "94": "New Zealand",
  "955": "Malaysia", "958": "Macau",
  "977": "ISSN", "978": "ISBN (Bookland)", "979": "ISBN/ISMN",
  "980": "Refund Receipts", "981": "Coupon", "982": "Coupon", "99": "Coupons",
}

function formatGTIN(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length <= 4) return digits
  const parts: string[] = []
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4))
  }
  return parts.join(" ")
}

function detectCountryPrefix(gtin: string): string | null {
  for (const [prefix, country] of Object.entries(COUNTRY_PREFIXES)) {
    if (gtin.startsWith(prefix)) return country
  }
  return null
}

const SCANNER_FORMATS: BarcodeFormat[] = [
  "ean_13", "ean_8", "upc_a", "upc_e",
  "code_128", "code_39", "code_39_standard", "code_93",
  "itf", "codabar",
  "qr_code", "data_matrix", "pdf417",
]

function parseBarcodeData(result: BarcodeResult): ParsedBarcode {
  const { value, format } = result
  const upper = format.toUpperCase()

  const isEAN = upper.includes("EAN") || upper.includes("UPC")
  const isQR = upper.includes("QR")

  if (isEAN) {
    const digits = value.replace(/\D/g, "")
    const country = detectCountryPrefix(digits)
    const metadata: { label: string; value: string }[] = []
    if (country) metadata.push({ label: "Country / Region", value: country })
    metadata.push({ label: "Format", value: format })
    metadata.push({ label: "Length", value: `${digits.length} digits` })
    if (digits.length === 13) {
      metadata.push({ label: "Check Digit", value: digits[digits.length - 1] })
    }
    return {
      formatted: formatGTIN(digits),
      label: "Product Barcode",
      type: "gtin",
      metadata,
    }
  }

  if (isQR) {
    const isURL = /^https?:\/\//i.test(value)
    const isEmail = /^mailto:/i.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    const isPhone = /^tel:/i.test(value) || /^\+?\d{7,15}$/.test(value)
    const metadata: { label: string; value: string }[] = [{ label: "Format", value: "QR Code" }]
    if (isURL) {
      metadata.push({ label: "Type", value: "URL" })
      return { formatted: value, label: "QR Code — URL", type: "url", metadata }
    }
    if (isEmail) {
      metadata.push({ label: "Type", value: "Email" })
      return { formatted: value, label: "QR Code — Email", type: "email", metadata }
    }
    if (isPhone) {
      metadata.push({ label: "Type", value: "Phone" })
      return { formatted: value, label: "QR Code — Phone", type: "phone", metadata }
    }
    metadata.push({ label: "Type", value: "Text" })
    return { formatted: value, label: "QR Code", type: "text", metadata }
  }

  return {
    formatted: value,
    label: format || "Barcode",
    type: "other",
    metadata: [{ label: "Format", value: format || "Unknown" }],
  }
}

function isSecureContext(): boolean {
  return typeof window !== "undefined" && (window.isSecureContext || location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
}

export function BarcodeScanner({
  onScan,
  onClose,
  className,
  continuous = false,
}: {
  onScan?: (result: BarcodeResult) => void
  onClose?: () => void
  className?: string
  continuous?: boolean
}) {
  const [state, setState] = useState<"idle" | "scanning" | "result">(continuous ? "scanning" : "idle")
  const [result, setResult] = useState<BarcodeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [facing, setFacing] = useState<"environment" | "user">("environment")
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const focusTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const parsed = result ? parseBarcodeData(result) : null

  const handleScan = (detectedCodes: IDetectedBarcode[]) => {
    if (state !== "scanning" || detectedCodes.length === 0) return
    const code = detectedCodes[0]
    const r: BarcodeResult = {
      value: code.rawValue,
      format: code.format,
      timestamp: Date.now(),
    }
    onScan?.(r)
    if (continuous) return // keep scanning, never show result
    setResult(r)
    setState("result")
  }

  const handleError = (error: IScannerError) => {
    const msg = error.message || String(error)
    if (msg.includes("Permission") || msg.includes("permission") || msg.includes("NotAllowed")) {
      setPermissionDenied(true)
      setError("Camera access denied. Please allow camera access in your browser settings.")
    } else {
      setError(msg)
    }
    setState("idle")
  }

  const handleCopy = async () => {
    if (result?.value) {
      try { await navigator.clipboard.writeText(result.value) } catch { }
    }
  }

  const handleRescan = () => {
    setResult(null)
    setState("scanning")
  }

  const handleClose = () => {
    setState("idle")
    onClose?.()
  }

  const handleTap = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    let clientX: number, clientY: number
    if ("touches" in e) {
      if (e.touches.length === 0) return
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }

    if (focusTimeoutRef.current) clearTimeout(focusTimeoutRef.current)
    setFocusPoint({ x: clientX - rect.left, y: clientY - rect.top })
    focusTimeoutRef.current = setTimeout(() => setFocusPoint(null), 600)
  }

  if (state === "scanning") {
    return (
      <div className={cn("relative w-full h-full min-h-[70vh] bg-black overflow-hidden rounded-2xl", className)}>
        <Scanner
          onScan={handleScan}
          onError={handleError}
          formats={SCANNER_FORMATS}
          constraints={{ facingMode: facing }}
          scanDelay={500}
          sound={true}
          components={{ torch: true, finder: false }}
          styles={{
            container: { width: "100%", height: "100%", minHeight: "70vh" },
            video: { objectFit: "cover" },
          }}
        />

        {/* Touch + overlay layer */}
        <div
          className="absolute inset-0 z-20"
          onClick={handleTap}
          onTouchStart={handleTap}
        >
          {/* Dark overlay with viewfinder cutout */}
          <div className="pointer-events-none relative w-full h-full">
            <div className="absolute inset-x-0 top-0 h-[30%] bg-black/50" />
            <div className="absolute inset-x-0 bottom-0 h-[30%] bg-black/50" />
            <div className="absolute top-[30%] left-0 bottom-[30%] w-[10%] bg-black/50" />
            <div className="absolute top-[30%] right-0 bottom-[30%] w-[10%] bg-black/50" />
          </div>

          {/* Focus indicator */}
          {focusPoint && (
            <div
              className="absolute pointer-events-none z-30"
              style={{ left: focusPoint.x - 24, top: focusPoint.y - 24 }}
            >
              <div className="size-12 animate-[focus-scan_0.6s_ease-out]">
                <div className="absolute inset-0 border-2 border-white/90 rounded-sm" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 size-1.5 rounded-full bg-white/90" />
              </div>
            </div>
          )}

          {/* Viewfinder frame */}
          <div className="pointer-events-none absolute top-[30%] left-[10%] right-[10%] bottom-[30%] flex items-center justify-center">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-white/80 rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-white/80 rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-white/80 rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-white/80 rounded-br-lg" />
            <div className="absolute inset-x-4 h-[2px] bg-primary/70 shadow-[0_0_12px_theme(colors.primary)] animate-[barcode-scan_2s_ease-in-out_infinite]" />
          </div>

          {/* Hint */}
          <div className="pointer-events-none absolute bottom-[calc(30%+24px)] inset-x-0 text-center">
            <p className="text-white/70 text-sm font-medium tracking-wide">
              Tap to focus · Point at a barcode
            </p>
          </div>

          {/* Top bar */}
          <div className="pointer-events-none absolute top-0 inset-x-0 flex items-center justify-between p-4">
            <Button
              variant="ghost"
              size="icon"
              className="pointer-events-auto rounded-full bg-black/30 text-white hover:bg-black/50 backdrop-blur-xs size-10"
              onClick={handleClose}
            >
              <X className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="pointer-events-auto rounded-full bg-black/30 text-white hover:bg-black/50 backdrop-blur-xs size-10"
              onClick={() => setFacing((f) => f === "environment" ? "user" : "environment")}
            >
              <RotateCcw className="size-5" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (state === "result" && result && parsed) {
    return (
      <div ref={containerRef} className={cn("space-y-6", className)}>
        <div className="flex flex-col items-center gap-4 pt-4">
          <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="size-8 text-primary" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Barcode Scanned</h2>
            <p className="text-sm text-muted-foreground mt-1">{parsed.label}</p>
          </div>
        </div>

        <div className="rounded-2xl border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="p-5 border-b border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">Scanned Value</p>
            <p className="text-lg font-mono font-semibold text-foreground break-all tracking-tight">{parsed.formatted}</p>
          </div>
          {parsed.metadata.length > 0 && (
            <div className="divide-y divide-border">
              {parsed.metadata.map((m, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm text-muted-foreground">{m.label}</span>
                  <span className="text-sm font-medium text-foreground">{m.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 rounded-full h-12 gap-2" onClick={handleCopy}>
            <Copy className="size-4" /> Copy
          </Button>
          <Button className="flex-1 rounded-full h-12 gap-2" onClick={handleRescan}>
            <ScanLine className="size-4" /> Scan Again
          </Button>
        </div>

        {parsed.formatted !== result.value && (
          <details className="group">
            <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors list-none flex items-center gap-1.5">
              <span className="inline-block transition-transform group-open:rotate-90">▸</span>
              Raw data
            </summary>
            <p className="mt-2 text-xs text-muted-foreground font-mono break-all bg-muted/50 rounded-lg p-3">{result.value}</p>
          </details>
        )}
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col items-center justify-center gap-8 py-16 px-6", className)}>
      <div className="size-24 rounded-full bg-primary/10 flex items-center justify-center">
        <Camera className="size-10 text-primary" />
      </div>
      <div className="text-center max-w-sm space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Scan Barcode</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Use your camera to scan product barcodes. Supports EAN, UPC, Code 128, QR codes, and more.
        </p>
      </div>

      {!isSecureContext() && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive max-w-sm text-center flex items-start gap-2">
          <ShieldAlert className="size-4 shrink-0 mt-0.5" />
          <span>Camera access requires HTTPS. Open this page over a secure connection.</span>
        </div>
      )}
      {permissionDenied && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-600 dark:text-amber-400 max-w-sm text-center">
          Camera access was denied. Please allow camera access in your browser settings, then reload.
        </div>
      )}
      {error && !permissionDenied && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive max-w-sm text-center">{error}</div>
      )}

      <Button
        size="lg"
        className="rounded-full h-14 px-10 gap-3 text-base shadow-lg hover:shadow-xl transition-all active:scale-[0.97]"
        onClick={() => { setError(null); setPermissionDenied(false); setState("scanning") }}
      >
        <Camera className="size-5" />
        Start Scanning
      </Button>
    </div>
  )
}
