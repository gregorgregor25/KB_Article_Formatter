import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle } from "lucide-react"

interface ValidationItem {
  label: string
  valid: boolean
  required: boolean
}

interface ValidationPanelProps {
  htmlContent: string
}

export default function ValidationPanel({ htmlContent }: ValidationPanelProps) {
  const getValidations = (): ValidationItem[] => {
    if (!htmlContent.trim()) return []
    
    // Create a temporary DOM element to parse HTML for more accurate validation
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = htmlContent
    
    const article = tempDiv.querySelector('article')
    const h1Elements = tempDiv.querySelectorAll('h1')
    const h2Elements = tempDiv.querySelectorAll('h2')
    const hrElements = tempDiv.querySelectorAll('hr')
    const audiencePara = tempDiv.querySelector('p.audience')
    
    return [
      {
        label: "Article wrapper element",
        valid: !!article && tempDiv.children.length === 1 && tempDiv.children[0].tagName === 'ARTICLE',
        required: true
      },
      {
        label: "Single H1 title",
        valid: h1Elements.length === 1,
        required: true
      },
      {
        label: "Audience paragraph",
        valid: !!audiencePara && audiencePara.innerHTML.includes("<strong>Audience:</strong>"),
        required: true
      },
      {
        label: "Overview section",
        valid: Array.from(h2Elements).some(h2 => h2.textContent === "Overview"),
        required: true
      },
      {
        label: "Steps section (if applicable)",
        valid: !Array.from(h2Elements).some(h2 => h2.textContent === "Steps") || 
               (Array.from(h2Elements).some(h2 => h2.textContent === "Steps") && !!tempDiv.querySelector("ol")),
        required: false
      },
      {
        label: "HR separators between sections",
        valid: hrElements.length >= 2,
        required: true
      },
      {
        label: "Semantic HTML structure",
        valid: !!(tempDiv.querySelector("ul") || tempDiv.querySelector("ol")),
        required: true
      },
      {
        label: "Proper section order",
        valid: validateSectionOrder(tempDiv),
        required: true
      },
      {
        label: "No dangerous content",
        valid: !htmlContent.includes("<script") && !htmlContent.includes("javascript:") && 
               !htmlContent.includes("onclick") && !htmlContent.includes("onerror"),
        required: true
      },
      {
        label: "British English spelling",
        valid: !htmlContent.includes("organization") || htmlContent.includes("organisation"),
        required: false
      },
      {
        label: "No inline CSS",
        valid: !htmlContent.includes('style="'),
        required: true
      },
      {
        label: "Descriptive link text",
        valid: validateLinkText(tempDiv),
        required: false
      },
      {
        label: "Placeholder compliance",
        valid: validatePlaceholders(htmlContent),
        required: false
      }
    ]
  }

  const validateSectionOrder = (element: HTMLElement): boolean => {
    const sections = Array.from(element.querySelectorAll('h1, h2'))
    if (sections.length === 0) return false
    
    // Should start with h1, then h2s
    if (sections[0].tagName !== 'H1') return false
    
    // All subsequent sections should be h2s (no h3+ before h2)
    const h2Sections = sections.slice(1)
    if (h2Sections.some(s => s.tagName !== 'H2')) return false
    
    // Check for expected section sequence
    const sectionNames = h2Sections.map(s => s.textContent?.toLowerCase() || '')
    const hasOverview = sectionNames.includes('overview')
    
    // Overview should come first among h2s
    const overviewIndex = sectionNames.indexOf('overview')
    if (hasOverview && overviewIndex !== 0) return false
    
    return hasOverview // At minimum, must have Overview as first h2
  }

  const validateLinkText = (element: HTMLElement): boolean => {
    const links = Array.from(element.querySelectorAll('a'))
    return links.every(link => {
      const text = link.textContent?.toLowerCase() || ''
      return !text.includes('click here') && !text.includes('here') && text.length > 3
    })
  }

  const validatePlaceholders = (html: string): boolean => {
    // Check that placeholders follow the [DESCRIPTION] format
    const placeholderRegex = /\[([^\]]+)\]/g
    const placeholders = html.match(placeholderRegex) || []
    
    return placeholders.every(placeholder => {
      // Should be descriptive and in caps
      const content = placeholder.slice(1, -1)
      return content.length > 3 && content === content.toUpperCase()
    })
  }

  const validations = getValidations()
  const requiredValidations = validations.filter(v => v.required)
  const optionalValidations = validations.filter(v => !v.required)
  
  const requiredPassed = requiredValidations.filter(v => v.valid).length
  const optionalPassed = optionalValidations.filter(v => v.valid).length

  if (!htmlContent.trim()) {
    return (
      <Card className="border-muted/50 shadow-lg">
        <CardHeader>
          <CardTitle className="text-lg font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-muted-foreground" />
            Validation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                No content to validate yet
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-muted/50 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Validation
          </CardTitle>
          <div className="flex gap-2">
            <Badge 
              variant={requiredPassed === requiredValidations.length ? "default" : "destructive"}
              className={requiredPassed === requiredValidations.length 
                ? "bg-primary text-primary-foreground border-primary/20" 
                : "bg-destructive text-destructive-foreground"}
            >
              {requiredPassed}/{requiredValidations.length} required
            </Badge>
            <Badge 
              variant="secondary"
              className="bg-secondary/10 text-secondary border-secondary/20"
            >
              {optionalPassed}/{optionalValidations.length} optional
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="bg-gradient-to-br from-primary/5 to-transparent p-4 rounded-xl border border-primary/10">
          <h4 className="text-sm font-semibold mb-3 text-foreground flex items-center gap-2">
            <div className="w-2 h-2 bg-primary rounded-full"></div>
            Required
          </h4>
          <div className="space-y-3">
            {requiredValidations.map((validation, index) => (
              <div key={index} className="flex items-center gap-3 text-sm">
                {validation.valid ? (
                  <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                )}
                <span className={validation.valid ? "text-foreground font-medium" : "text-muted-foreground"}>
                  {validation.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {optionalValidations.length > 0 && (
          <div className="bg-gradient-to-br from-secondary/5 to-transparent p-4 rounded-xl border border-secondary/10">
            <h4 className="text-sm font-semibold mb-3 text-foreground flex items-center gap-2">
              <div className="w-2 h-2 bg-secondary rounded-full"></div>
              Optional
            </h4>
            <div className="space-y-3">
              {optionalValidations.map((validation, index) => (
                <div key={index} className="flex items-center gap-3 text-sm">
                  {validation.valid ? (
                    <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                  )}
                  <span className={validation.valid ? "text-foreground font-medium" : "text-muted-foreground"}>
                    {validation.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}