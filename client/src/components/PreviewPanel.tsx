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
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">Article Preview</CardTitle>
            {validations.length > 0 && (
              <Badge variant={validCount === validations.length ? "default" : "secondary"}>
                {validCount}/{validations.length} checks
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === "preview" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("preview")}
                data-testid="button-preview-mode"
                className="rounded-r-none"
              >
                <Eye className="w-3 h-3 mr-1" />
                Preview
              </Button>
              <Button
                variant={viewMode === "code" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("code")}
                data-testid="button-code-mode"
                className="rounded-l-none"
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
      
      <CardContent className="flex-1 p-4 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">Transforming article...</p>
            </div>
          </div>
        ) : !htmlContent.trim() ? (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-medium mb-2">No content yet</h3>
              <p className="text-sm text-muted-foreground">
                Add some notes to the input panel and click transform to see the formatted article here.
              </p>
            </div>
          </div>
        ) : (
          <div className="h-full overflow-auto">
            {viewMode === "preview" ? (
              <div 
                className="prose prose-sm max-w-none prose-h1:text-xl prose-h2:text-lg prose-h1:mb-2 prose-h2:mb-2 prose-hr:my-4"
                dangerouslySetInnerHTML={{ __html: htmlContent }}
                data-testid="article-preview"
              />
            ) : (
              <pre className="text-xs font-mono bg-muted p-4 rounded-md overflow-auto h-full whitespace-pre-wrap">
                <code data-testid="article-code">{htmlContent}</code>
              </pre>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}