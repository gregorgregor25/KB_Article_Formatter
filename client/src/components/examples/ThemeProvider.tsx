import { ThemeProvider } from '../ThemeProvider'
import { Button } from "@/components/ui/button"

export default function ThemeProviderExample() {
  return (
    <ThemeProvider defaultTheme="dark">
      <div className="p-4 space-y-4 bg-background text-foreground min-h-[200px]">
        <h3 className="text-lg font-semibold">Theme Provider Example</h3>
        <p className="text-muted-foreground">This demonstrates the theme provider with dark mode as default.</p>
        <Button>Sample Button</Button>
      </div>
    </ThemeProvider>
  )
}