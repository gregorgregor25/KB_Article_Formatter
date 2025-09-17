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
    <Card className="border-primary/20 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Input Notes
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
              {charCount} chars
            </Badge>
            {hasBackup && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRestoreBackup}
                data-testid="button-restore-backup"
                title="Restore auto-saved content"
                className="hover:bg-primary/10 rounded-xl"
              >
                <RefreshCw className="w-3 h-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              data-testid="button-clear-input"
              className="hover:bg-secondary/10 rounded-xl"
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
              className="border-primary/30 hover:border-primary/50 hover:bg-primary/5 rounded-xl"
              data-testid={`button-template-${index}`}
            >
              {template.name}
            </Button>
          ))}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Paste your rough notes here... Include any sections like steps, prerequisites, troubleshooting info, and related links. The AI will format these into a proper KB article structure."
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          className="min-h-[300px] border-primary/20 focus:border-primary/50 focus:ring-primary/20 rounded-xl font-mono text-sm"
          data-testid="textarea-input"
        />
        
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Write your rough notes and ideas. The AI will structure them into a proper KB article.
          </p>
          
          <Button
            onClick={onTransform}
            disabled={!value.trim() || isTransforming}
            size="lg"
            className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            data-testid="button-transform"
          >
            {isTransforming ? (
              <>
                <Wand2 className="w-4 h-4 mr-2 animate-spin" />
                Transforming...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Transform Article
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}