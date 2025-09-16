import { ThemeProvider } from "@/components/ThemeProvider"
import MainLayout from "@/components/MainLayout"

export default function Home() {
  return (
    <ThemeProvider defaultTheme="dark">
      <MainLayout />
    </ThemeProvider>
  )
}