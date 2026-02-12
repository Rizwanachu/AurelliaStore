import { ReactNode, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { redirectToLogin, isUnauthorizedError } from "@/lib/auth-utils";
import { useAuth } from "@/hooks/use-auth";
import { AurelleShell } from "@/components/AurelleShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      redirectToLogin((opts) => toast(opts));
    }
  }, [isAuthenticated, isLoading, toast]);

  // If backend returns 401 during render it will be handled per-query; this is just a guard.
  // Pages should still handle query errors via isUnauthorizedError.

  return <AurelleShell mode="admin">{children}</AurelleShell>;
}

export { isUnauthorizedError };
