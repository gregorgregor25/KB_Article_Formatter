import MainLayout from '../MainLayout'
import { ThemeProvider } from '../ThemeProvider'
import { Toaster } from "@/components/ui/toaster"

export default function MainLayoutExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <div className="h-[800px]">
        <MainLayout />
      </div>
      <Toaster />
    </ThemeProvider>
  )
}