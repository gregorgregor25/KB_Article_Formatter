import MainLayout from "@/components/MainLayout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, LogOut } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user, logoutMutation } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Header with user info and admin controls */}
      <header className="border-b bg-card/50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-semibold">KB Article Formatter</h1>
              {user && (
                <Badge variant="secondary" data-testid="user-info">
                  {user.username}
                  {user.isAdmin && (
                    <span className="ml-1 text-xs bg-primary/20 px-1 rounded">Admin</span>
                  )}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* Admin Panel Link for Admin Users */}
              {user?.isAdmin && (
                <Button asChild variant="outline" size="sm" data-testid="button-admin-panel">
                  <Link href="/admin">
                    <Settings className="h-4 w-4 mr-2" />
                    Admin Panel
                  </Link>
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - KB Article Formatter */}
      <MainLayout />
    </div>
  );
}