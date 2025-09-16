import { useState } from "react"
import Header from "./Header"
import InputPanel from "./InputPanel"
import PreviewPanel from "./PreviewPanel"
import ValidationPanel from "./ValidationPanel"

export default function MainLayout() {
  const [inputText, setInputText] = useState("")
  const [htmlOutput, setHtmlOutput] = useState("")
  const [isTransforming, setIsTransforming] = useState(false)

  // Mock transformation for prototype - in real app this would call the backend API
  const handleTransform = async () => {
    if (!inputText.trim()) return
    
    setIsTransforming(true)
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Mock transformation logic for prototype
    const mockHtml = generateMockArticle(inputText)
    setHtmlOutput(mockHtml)
    setIsTransforming(false)
  }

  // Mock article generation for prototype
  const generateMockArticle = (input: string): string => {
    // Extract potential title from first line
    const lines = input.split('\n').filter(line => line.trim())
    const title = lines[0]?.replace(/^(Title:|How to|Troubleshoot)/i, '').trim() || "Sample Article"
    
    // Basic template with mock content
    return `<article>
  <h1>${title}</h1>
  <p class="audience"><strong>Audience:</strong> Administrators</p>
  <hr>
  <h2>Overview</h2>
  <p>This article explains how to ${title.toLowerCase()} in your system.</p>
  <hr>
  <h2>Prerequisites</h2>
  <ul>
    <li>Administrator access to the system</li>
    <li>Basic understanding of the interface</li>
  </ul>
  <hr>
  <h2>Steps</h2>
  <ol>
    <li>Navigate to the appropriate section in your dashboard.</li>
    <li>Locate the relevant settings or configuration options.</li>
    <li>Make the necessary changes as described in your notes.</li>
    <li>Save your changes to apply the new configuration.</li>
  </ol>
  <hr>
  <h2>Troubleshooting</h2>
  <ul>
    <li>If you encounter access issues, confirm your administrator permissions.</li>
    <li>For configuration problems, try refreshing the page and repeating the steps.</li>
  </ul>
  <hr>
  <h2>Further reading</h2>
  <ul>
    <li><a href="[GUIDE_URL]">Related system documentation</a></li>
  </ul>
</article>`
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header />
      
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