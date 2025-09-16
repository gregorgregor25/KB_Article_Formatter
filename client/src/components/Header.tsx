import { Moon, Sun, Settings, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "./ThemeProvider"
import { HealthIndicator } from "./HealthStatus"

export default function Header() {
  const { theme, setTheme } = useTheme()

  return (
    <header className="flex items-center justify-between p-4 border-b bg-background">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-md">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">KB Article Formatter</h1>
          <p className="text-sm text-muted-foreground">Transform notes to knowledge base articles</p>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <HealthIndicator />
        
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            data-testid="button-theme-toggle"
          >
            {theme === "light" ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </Button>
          
          <Button variant="ghost" size="icon" data-testid="button-settings">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}