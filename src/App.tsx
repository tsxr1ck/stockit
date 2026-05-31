import { BrowserRouter, Routes, Route } from "react-router-dom"
import Scan from "./pages/Scan"
import { ThemeProvider } from "@/components/theme-provider"

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Scan />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
