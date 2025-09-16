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
    
    return [
      {
        label: "Article wrapper element",
        valid: htmlContent.includes("<article>") && htmlContent.includes("</article>"),
        required: true
      },
      {
        label: "Single H1 title",
        valid: (htmlContent.match(/<h1>/g) || []).length === 1,
        required: true
      },
      {
        label: "Audience paragraph",
        valid: htmlContent.includes('class="audience"') && htmlContent.includes("<strong>Audience:</strong>"),
        required: true
      },
      {
        label: "Overview section",
        valid: htmlContent.includes("<h2>Overview</h2>"),
        required: true
      },
      {
        label: "Steps section",
        valid: htmlContent.includes("<h2>Steps</h2>") && htmlContent.includes("<ol>"),
        required: false
      },
      {
        label: "HR separators",
        valid: (htmlContent.match(/<hr>/g) || []).length >= 2,
        required: true
      },
      {
        label: "Semantic HTML tags",
        valid: htmlContent.includes("<ol>") || htmlContent.includes("<ul>"),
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
        label: "No marketing language",
        valid: !htmlContent.toLowerCase().includes("amazing") && !htmlContent.toLowerCase().includes("awesome"),
        required: false
      }
    ]
  }

  const validations = getValidations()
  const requiredValidations = validations.filter(v => v.required)
  const optionalValidations = validations.filter(v => !v.required)
  
  const requiredPassed = requiredValidations.filter(v => v.valid).length
  const optionalPassed = optionalValidations.filter(v => v.valid).length

  if (!htmlContent.trim()) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-muted-foreground" />
            Validation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            No content to validate yet
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Validation</CardTitle>
          <div className="flex gap-2">
            <Badge variant={requiredPassed === requiredValidations.length ? "default" : "destructive"}>
              {requiredPassed}/{requiredValidations.length} required
            </Badge>
            <Badge variant="secondary">
              {optionalPassed}/{optionalValidations.length} optional
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div>
          <h4 className="text-sm font-medium mb-2 text-foreground">Required</h4>
          <div className="space-y-2">
            {requiredValidations.map((validation, index) => (
              <div key={index} className="flex items-center gap-2 text-sm">
                {validation.valid ? (
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                )}
                <span className={validation.valid ? "text-foreground" : "text-muted-foreground"}>
                  {validation.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {optionalValidations.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2 text-foreground">Optional</h4>
            <div className="space-y-2">
              {optionalValidations.map((validation, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  {validation.valid ? (
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                  )}
                  <span className={validation.valid ? "text-foreground" : "text-muted-foreground"}>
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