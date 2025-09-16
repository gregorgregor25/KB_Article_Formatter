import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Wand2, RotateCcw, RefreshCw } from "lucide-react"

interface InputPanelProps {
  value: string
  onChange: (value: string) => void
  onTransform: () => void
  isTransforming?: boolean
}

export default function InputPanel({ value, onChange, onTransform, isTransforming = false }: InputPanelProps) {
  const [charCount, setCharCount] = useState(value.length)
  const [hasBackup, setHasBackup] = useState(false)

  useEffect(() => {
    setCharCount(value.length)
  }, [value])

  useEffect(() => {
    // Check if there's a backup available
    const backup = localStorage.getItem("kb-formatter-draft-backup")
    setHasBackup(!!backup && backup !== '""' && backup !== JSON.stringify(value))
  }, [value])

  const handleChange = (newValue: string) => {
    onChange(newValue)
    setCharCount(newValue.length)
  }

  const handleClear = () => {
    const confirmed = window.confirm("Clear all content? This will remove your current draft.")
    if (confirmed) {
      onChange("")
      setCharCount(0)
    }
  }

  const handleRestoreBackup = () => {
    try {
      const backup = localStorage.getItem("kb-formatter-draft-backup")
      if (backup) {
        const backupContent = JSON.parse(backup)
        if (backupContent && backupContent !== value) {
          onChange(backupContent)
          setCharCount(backupContent.length)
          setHasBackup(false)
        }
      }
    } catch (error) {
      console.error("Failed to restore backup:", error)
    }
  }

  // Quick templates for common KB article types
  const insertTemplate = (template: string) => {
    onChange(template)
    setCharCount(template.length)
  }

  const templates = [
    {
      name: "Basic How-to",
      content: `Title: How to [action]
Audience: [user type]

Overview: Brief description of what this article covers.

Prerequisites:
- Required access or permissions
- Necessary setup or configuration

Steps:
1. First action step
2. Second action step  
3. Final step

Common issues:
- Problem and solution
- Another issue and fix

Related articles:
- Link to related guide`
    },
    {
      name: "Troubleshooting",
      content: `Title: Troubleshoot [issue]
Audience: [user type]

Overview: How to resolve [specific problem].

Symptoms:
- What users might see
- Error messages

Causes:
- Most common reasons
- Less common causes

Solutions:
1. Try this first
2. If that doesn't work, try this
3. Final solution

Prevention:
- How to avoid this issue`
    }
  ]

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Input Notes</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {charCount} chars
            </Badge>
            {hasBackup && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRestoreBackup}
                data-testid="button-restore-backup"
                title="Restore auto-saved content"
              >
                <RefreshCw className="w-3 h-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              data-testid="button-clear-input"
            >
              <RotateCcw className="w-3 h-3" />
            </Button>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          {templates.map((template, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => insertTemplate(template.content)}
              data-testid={`button-template-${index}`}
            >
              {template.name}
            </Button>
          ))}
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col gap-4 p-4">
        <Textarea
          placeholder="Paste your rough notes here... Include any sections like steps, prerequisites, troubleshooting info, and related links. The AI will format these into a proper KB article structure."
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          className="flex-1 min-h-0 resize-none font-mono text-sm"
          data-testid="textarea-input"
        />
        
        <Button
          onClick={onTransform}
          disabled={!value.trim() || isTransforming}
          className="w-full"
          data-testid="button-transform"
        >
          <Wand2 className="w-4 h-4 mr-2" />
          {isTransforming ? "Transforming..." : "Transform to KB Article"}
        </Button>
      </CardContent>
    </Card>
  )
}