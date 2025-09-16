import { useState } from "react"
import Header from "./Header"
import InputPanel from "./InputPanel"
import PreviewPanel from "./PreviewPanel"
import ValidationPanel from "./ValidationPanel"
import HealthStatus from "./HealthStatus"
import { useLocalStorage, useAutoSave } from "@/hooks/useLocalStorage"

export default function MainLayout() {
  const [inputText, setInputText] = useLocalStorage("kb-formatter-draft", "")
  const [htmlOutput, setHtmlOutput] = useLocalStorage("kb-formatter-output", "")
  const [isTransforming, setIsTransforming] = useState(false)

  // Auto-save draft content every 2 seconds
  useAutoSave("kb-formatter-draft-backup", inputText, 2000)

  // Transform notes using AI API
  const handleTransform = async () => {
    if (!inputText.trim()) return
    
    setIsTransforming(true)
    
    try {
      const response = await fetch('/api/transform-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roughNotes: inputText
        }),
      })
      
      const data = await response.json()
      
      if (data.success) {
        setHtmlOutput(data.htmlContent)
        // Clear backup after successful transformation
        localStorage.removeItem("kb-formatter-draft-backup")
      } else {
        console.error('Transformation failed:', data.error)
        setHtmlOutput(`<article>
  <h1>Transformation Error</h1>
  <p class="audience"><strong>Error:</strong> ${data.error || 'Unknown error occurred'}</p>
  <hr>
  <h2>What happened</h2>
  <p>There was an issue transforming your notes. Please check your input and try again.</p>
</article>`)
      }
    } catch (error) {
      console.error('Network error:', error)
      setHtmlOutput(`<article>
  <h1>Connection Error</h1>
  <p class="audience"><strong>Error:</strong> Network connection failed</p>
  <hr>
  <h2>What happened</h2>
  <p>Could not connect to the transformation service. Please check your connection and try again.</p>
</article>`)
    } finally {
      setIsTransforming(false)
    }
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
            isTransforming={isTransforming}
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
            isLoading={isTransforming}
          />
        </div>
      </main>
    </div>
  )
}