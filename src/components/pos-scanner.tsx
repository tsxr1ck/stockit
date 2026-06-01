import { Scanner } from "@yudiel/react-qr-scanner"
import type { IDetectedBarcode } from "@yudiel/react-qr-scanner"
import type { BarcodeFormat } from "barcode-detector"
import type { IScannerError } from "@yudiel/react-qr-scanner"
import { cn } from "@/lib/utils"

const POS_FORMATS: BarcodeFormat[] = [
  "ean_13", "ean_8", "upc_a", "upc_e",
  "code_128", "code_39", "code_93",
  "itf", "codabar",
  "qr_code", "data_matrix", "pdf417",
]

export function POSScanner({
  onScan,
  onError,
  className,
}: {
  onScan: (value: string) => void
  onError?: (message: string) => void
  className?: string
}) {
  const handleScan = (detectedCodes: IDetectedBarcode[]) => {
    if (detectedCodes.length === 0) return
    onScan(detectedCodes[0].rawValue)
  }

  const handleError = (error: IScannerError) => {
    const msg = error.message || String(error)
    onError?.(msg)
  }

  return (
    <div className={cn("relative w-full h-full min-h-[40vh] bg-black overflow-hidden rounded-2xl", className)}>
      <Scanner
        onScan={handleScan}
        onError={handleError}
        formats={POS_FORMATS}
        constraints={{ facingMode: "environment" }}
        scanDelay={800}
        components={{ finder: false }}
        styles={{
          container: { width: "100%", height: "100%", minHeight: "40vh" },
          video: { objectFit: "cover" },
        }}
      />

      {/* Viewfinder overlay — just corner brackets, no result UI */}
      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="absolute inset-x-0 top-0 h-[25%] bg-black/50" />
        <div className="absolute inset-x-0 bottom-0 h-[25%] bg-black/50" />
        <div className="absolute top-[25%] left-0 bottom-[25%] w-[12%] bg-black/50" />
        <div className="absolute top-[25%] right-0 bottom-[25%] w-[12%] bg-black/50" />

        {/* Corner brackets */}
        <div className="absolute top-[25%] left-[12%] w-8 h-8 border-t-[3px] border-l-[3px] border-white/80 rounded-tl-lg" />
        <div className="absolute top-[25%] right-[12%] w-8 h-8 border-t-[3px] border-r-[3px] border-white/80 rounded-tr-lg" />
        <div className="absolute bottom-[25%] left-[12%] w-8 h-8 border-b-[3px] border-l-[3px] border-white/80 rounded-bl-lg" />
        <div className="absolute bottom-[25%] right-[12%] w-8 h-8 border-b-[3px] border-r-[3px] border-white/80 rounded-br-lg" />

        {/* Scan line */}
        <div className="absolute left-[14%] right-[14%] top-[25%] bottom-[25%]">
          <div className="absolute inset-x-0 h-[2px] bg-primary/70 shadow-[0_0_10px_theme(colors.primary)] animate-[barcode-scan_2s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  )
}
