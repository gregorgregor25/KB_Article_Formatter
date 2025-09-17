import { useMutation, useQueryClient } from "@tanstack/react-query"
import Header from "./Header"
import InputPanel from "./InputPanel"
import PreviewPanel from "./PreviewPanel"
import ValidationPanel from "./ValidationPanel"
import HealthStatus from "./HealthStatus"
import { useLocalStorage, useAutoSave } from "@/hooks/useLocalStorage"
import { useToast } from "@/hooks/use-toast"
import type { TransformArticleRequest, TransformArticleResponse } from "@shared/schema"

export default function MainLayout() {
  const [inputText, setInputText] = useLocalStorage("kb-formatter-draft", "")
  const [htmlOutput, setHtmlOutput] = useLocalStorage("kb-formatter-output", "")
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Auto-save draft content every 2 seconds
  useAutoSave("kb-formatter-draft-backup", inputText, 2000)

  // Transform notes using React Query mutation
  const transformMutation = useMutation({
    mutationFn: async (request: TransformArticleRequest): Promise<TransformArticleResponse> => {
      const response = await fetch('/api/transform-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
      }
      
      return response.json()
    },
    onSuccess: (data) => {
      if (data.success) {
        setHtmlOutput(data.htmlContent)
        // Clear backup after successful transformation
        localStorage.removeItem("kb-formatter-draft-backup")
        
        toast({
          title: "Success",
          description: "Article transformed successfully",
        })
        
        // Invalidate health query to refresh status
        queryClient.invalidateQueries({ queryKey: ['health'] })
      } else {
        const errorArticle = `<article>
  <h1>Transformation Error</h1>
  <p class="audience"><strong>Error:</strong> ${data.error || 'Unknown error occurred'}</p>
  <hr>
  <h2>What happened</h2>
  <p>There was an issue transforming your notes. Please check your input and try again.</p>
</article>`
        setHtmlOutput(errorArticle)
        
        toast({
          title: "Transformation failed",
          description: data.error || "Unknown error occurred",
          variant: "destructive",
        })
      }
    },
    onError: (error) => {
      const errorArticle = `<article>
  <h1>Connection Error</h1>
  <p class="audience"><strong>Error:</strong> ${error.message}</p>
  <hr>
  <h2>What happened</h2>
  <p>Could not connect to the transformation service. Please check your connection and try again.</p>
</article>`
      setHtmlOutput(errorArticle)
      
      toast({
        title: "Connection error",
        description: error.message,
        variant: "destructive",
      })
    }
  })

  const handleTransform = () => {
    if (!inputText.trim()) {
      toast({
        title: "Input required",
        description: "Please enter some notes to transform",
        variant: "destructive",
      })
      return
    }
    
    transformMutation.mutate({ roughNotes: inputText })
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-6 pt-2">
        <HealthStatus />
      </div>
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-primary/5 via-accent to-secondary/5 border-b">
        <div className="container mx-auto px-6 py-16">
          <div className="max-w-4xl">
            <h1 className="text-4xl font-bold text-foreground mb-4">
              Transform your notes into professional knowledge base articles
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl">
              Convert rough notes and ideas into polished, structured articles that follow Zendesk Guide standards with AI-powered formatting.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span>AI-Powered</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-secondary rounded-full"></div>
                <span>Real-time Validation</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span>Auto-save Drafts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Section - Takes 2 columns on large screens */}
          <div className="lg:col-span-2 space-y-6">
            <InputPanel
              value={inputText}
              onChange={setInputText}
              onTransform={handleTransform}
              isTransforming={transformMutation.isPending}
            />
            
            <ValidationPanel htmlContent={htmlOutput} />
          </div>
          
          {/* Preview Section - Takes 1 column */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <PreviewPanel 
                htmlContent={htmlOutput}
                isLoading={transformMutation.isPending}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}