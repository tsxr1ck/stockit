import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Camera, Image as ImageIcon } from "lucide-react"

export function ImageCapture({ onCapture }: { onCapture: (base64: string) => void }) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)

    const reader = new FileReader()

    reader.onerror = () => {
      setError("Failed to read the image file. Please try again.")
    }

    reader.onload = (event) => {
      const img = new Image()

      img.onerror = () => {
        setError("Unsupported image format. Please try a different image.")
      }

      img.onload = () => {
        const canvas = document.createElement("canvas")
        const MAX_WIDTH = 400
        const scaleSize = MAX_WIDTH / img.width
        canvas.width = MAX_WIDTH
        canvas.height = img.height * scaleSize

        const ctx = canvas.getContext("2d")
        if (!ctx) {
          setError("Unable to process the image. Please try again.")
          return
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7)
        setPreview(compressedBase64)
        onCapture(compressedBase64)
      }

      img.src = event.target?.result as string
    }

    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {preview ? (
        <img src={preview} alt="Product Preview" className="w-32 h-32 object-cover rounded-xl border" />
      ) : (
        <div className="w-32 h-32 bg-muted rounded-xl flex items-center justify-center border border-dashed">
          <ImageIcon className="size-8 text-muted-foreground" />
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive text-center max-w-xs">{error}</p>
      )}

      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
        <Camera className="mr-2 size-4" /> Take Picture
      </Button>
    </div>
  )
}
