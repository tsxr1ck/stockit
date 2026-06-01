import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom"
import Scan from "./pages/Scan"
import Inventory from "./pages/Inventory"
import POS from "./pages/POS"
import { ThemeProvider } from "@/components/theme-provider"
import { Barcode, PackageOpen, ShoppingCart } from "lucide-react"

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="min-h-dvh bg-background flex flex-col">
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<Scan />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/pos" element={<POS />} />
            </Routes>
          </div>

          <nav className="sticky bottom-0 z-10 bg-background/80 backdrop-blur-xl border-t border-border">
            <div className="flex items-center justify-around h-16 px-4 max-w-md mx-auto">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2 px-4 rounded-xl transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                <Barcode className="size-5" />
                <span className="text-[11px] font-medium">Scan</span>
              </NavLink>
              <NavLink
                to="/pos"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2 px-4 rounded-xl transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                <ShoppingCart className="size-5" />
                <span className="text-[11px] font-medium">POS</span>
              </NavLink>
              <NavLink
                to="/inventory"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2 px-4 rounded-xl transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                <PackageOpen className="size-5" />
                <span className="text-[11px] font-medium">Inventory</span>
              </NavLink>
            </div>
          </nav>
        </div>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
