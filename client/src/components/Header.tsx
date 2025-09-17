import { Moon, Sun, Settings, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "./ThemeProvider"
import { HealthIndicator } from "./HealthStatus"

export default function Header() {
  const { theme, setTheme } = useTheme()

  return (
    <header className="bg-card/60 backdrop-blur-sm border-b border-border/50 sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-primary to-secondary rounded-xl">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                KB Article Formatter
              </h1>
              <p className="text-sm text-muted-foreground">AI-powered documentation tool</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <HealthIndicator />
            
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                data-testid="button-theme-toggle"
                className="rounded-xl hover:bg-primary/10"
              >
                {theme === "light" ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </Button>
              
              <Button 
                variant="ghost" 
                size="icon" 
                data-testid="button-settings"
                className="rounded-xl hover:bg-primary/10"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}