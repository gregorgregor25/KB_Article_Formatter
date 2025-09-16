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
    <div className="h-screen flex flex-col bg-background">
      <Header />
      <div className="px-4 pt-2">
        <HealthStatus />
      </div>
      
      <main className="flex-1 flex gap-4 p-4 min-h-0">
        {/* Input Panel - 40% width */}
        <div className="w-2/5 flex flex-col gap-4">
          <InputPanel
            value={inputText}
            onChange={setInputText}
            onTransform={handleTransform}
            isTransforming={transformMutation.isPending}
          />
          
          {/* Validation Panel */}
          <div className="h-64">
            <ValidationPanel htmlContent={htmlOutput} />
          </div>
        </div>
        
        {/* Preview Panel - 60% width */}
        <div className="flex-1">
          <PreviewPanel 
            htmlContent={htmlOutput}
            isLoading={transformMutation.isPending}
          />
        </div>
      </main>
    </div>
  )
}