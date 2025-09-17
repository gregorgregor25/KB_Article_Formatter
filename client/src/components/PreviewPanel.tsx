import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Copy, Eye, Code, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PreviewPanelProps {
  htmlContent: string
  isLoading?: boolean
}

export default function PreviewPanel({ htmlContent, isLoading = false }: PreviewPanelProps) {
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview")
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(htmlContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast({
        title: "Copied to clipboard",
        description: "HTML content has been copied to your clipboard.",
      })
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Failed to copy content to clipboard.",
        variant: "destructive",
      })
    }
  }

  const getValidationStatus = () => {
    if (!htmlContent.trim()) return []
    
    const validations = [
      { label: "Has <article> wrapper", valid: htmlContent.includes("<article>") },
      { label: "Has <h1> title", valid: htmlContent.includes("<h1>") },
      { label: "Has audience section", valid: htmlContent.includes('class="audience"') },
      { label: "Has overview section", valid: htmlContent.includes("<h2>Overview</h2>") },
      { label: "Has steps section", valid: htmlContent.includes("<h2>Steps</h2>") },
      { label: "Uses <hr> separators", valid: htmlContent.includes("<hr>") },
    ]
    
    return validations
  }

  const validations = getValidationStatus()
  const validCount = validations.filter(v => v.valid).length

  return (
    <Card className="border-secondary/20 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-lg font-semibold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
              Article Preview
            </CardTitle>
            {validations.length > 0 && (
              <Badge 
                variant={validCount === validations.length ? "default" : "secondary"}
                className={validCount === validations.length ? "bg-primary text-primary-foreground" : "bg-secondary/10 text-secondary border-secondary/20"}
              >
                {validCount}/{validations.length} checks
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-muted/30 rounded-xl p-1">
              <Button
                variant={viewMode === "preview" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("preview")}
                data-testid="button-preview-mode"
                className="rounded-lg"
              >
                <Eye className="w-3 h-3 mr-1" />
                Preview
              </Button>
              <Button
                variant={viewMode === "code" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("code")}
                data-testid="button-code-mode"
                className="rounded-lg"
              >
                <Code className="w-3 h-3 mr-1" />
                HTML
              </Button>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              disabled={!htmlContent.trim()}
              data-testid="button-copy-html"
              className="border-secondary/30 hover:border-secondary/50 hover:bg-secondary/5 rounded-xl"
            >
              {copied ? (
                <Check className="w-3 h-3 mr-1" />
              ) : (
                <Copy className="w-3 h-3 mr-1" />
              )}
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="min-h-[400px]">
        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Transforming article...</p>
            </div>
          </div>
        ) : !htmlContent.trim() ? (
          <div className="flex items-center justify-center h-96 text-center">
            <div>
              <div className="w-16 h-16 bg-gradient-to-br from-secondary/10 to-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="font-semibold mb-2 text-foreground">No content yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Add some notes to the input panel and click transform to see the formatted article here.
              </p>
            </div>
          </div>
        ) : (
          <div className="min-h-[350px]">
            {viewMode === "preview" ? (
              <div 
                className="prose prose-sm max-w-none prose-h1:text-xl prose-h2:text-lg prose-h1:mb-2 prose-h2:mb-2 prose-hr:my-4 bg-gradient-to-br from-muted/30 to-accent/20 rounded-xl p-6 border border-primary/10"
                dangerouslySetInnerHTML={{ __html: htmlContent }}
                data-testid="article-preview"
              />
            ) : (
              <pre className="text-xs font-mono bg-muted/50 p-6 rounded-xl border border-secondary/20 overflow-auto min-h-[350px] whitespace-pre-wrap">
                <code data-testid="article-code">{htmlContent}</code>
              </pre>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}