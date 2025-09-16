import { useQuery } from "@tanstack/react-query"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { AlertTriangle, CheckCircle2, X } from "lucide-react"
import { useState } from "react"
import type { HealthCheckResponse } from "@shared/schema"

export default function HealthStatus() {
  const [isDismissed, setIsDismissed] = useState(false)

  const { data: health, isError } = useQuery<HealthCheckResponse>({
    queryKey: ["health"],
    queryFn: async () => {
      const response = await fetch("/api/health")
      if (!response.ok) {
        throw new Error("Health check failed")
      }
      return response.json()
    },
    refetchInterval: 30000, // Check every 30 seconds
    retry: 3
  })

  // Don't show anything if dismissed or if health check is working fine
  if (isDismissed || isError || !health || health.services.openai.configured) {
    return null
  }

  return (
    <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950" data-testid="alert-health-status">
      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
      <AlertDescription className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-amber-800 dark:text-amber-200">
            OpenAI API key not configured. Transform feature is disabled.
          </span>
          <a
            href="https://docs.replit.com/hosting/databases-auth/openai-integration"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200 underline"
            data-testid="link-openai-setup"
          >
            Setup guide
          </a>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsDismissed(true)}
          className="h-6 w-6 p-0 text-amber-600 hover:text-amber-800 dark:text-amber-400"
          data-testid="button-dismiss-health-alert"
        >
          <X className="h-3 w-3" />
        </Button>
      </AlertDescription>
    </Alert>
  )
}

export function HealthIndicator() {
  const { data: health, isLoading, isError } = useQuery<HealthCheckResponse>({
    queryKey: ["health"],
    queryFn: async () => {
      const response = await fetch("/api/health")
      if (!response.ok) {
        throw new Error("Health check failed")
      }
      return response.json()
    },
    refetchInterval: 30000,
    retry: 3
  })

  if (isLoading) return null

  const isHealthy = !isError && health?.services.openai.configured

  return (
    <div className="flex items-center gap-1" data-testid="health-indicator">
      {isHealthy ? (
        <CheckCircle2 className="h-3 w-3 text-green-600 dark:text-green-400" />
      ) : (
        <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
      )}
      <span className="text-xs text-muted-foreground">
        {isHealthy ? "API Ready" : "API Issue"}
      </span>
    </div>
  )
}