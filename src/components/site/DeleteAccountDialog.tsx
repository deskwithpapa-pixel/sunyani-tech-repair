import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import {
  requestAccountDeletion,
  processAccountDeletion,
  retryAuthDeletion,
  getDeletionStatus,
} from "@/lib/account-deletion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DeletionStage =
  "idle" | "requesting" | "processing" | "auth_deleting" | "completed" | "failed" | "retrying";

export function DeleteAccountDialog({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<DeletionStage>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [isRetry, setIsRetry] = useState(false);

  const navigate = useNavigate();
  const requestDeletionFn = useServerFn(requestAccountDeletion);
  const processDeletionFn = useServerFn(processAccountDeletion);
  const retryAuthFn = useServerFn(retryAuthDeletion);
  const getStatusFn = useServerFn(getDeletionStatus);
  const { signOut } = useAuth();

  const handleOpenChange = (newOpen: boolean) => {
    if (busy) return;
    setOpen(newOpen);
    if (!newOpen) {
      setPassword("");
      setConfirmation("");
      setError(null);
      setStage("idle");
      setStatusMessage("");
      setFreshToken(null);
      setIsRetry(false);
    }
  };

  const requestDeletion = async (token: string) => {
    setStage("requesting");
    setStatusMessage("Creating deletion request...");

    try {
      await requestDeletionFn({
        data: { confirmation: "DELETE" },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setStatusMessage("Deletion requested. Processing your data...");
      await processDeletion(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request deletion");
      setStage("failed");
    }
  };

  const processDeletion = async (token: string) => {
    setStage("processing");
    setStatusMessage("Preserving business records and removing personal data...");

    try {
      await processDeletionFn({
        data: { confirmation: "DELETE" },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setStage("completed");
      setStatusMessage("Account deletion completed successfully.");
      handleCompletion();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Deletion failed";
      setError(message);

      // Check if it's an auth deletion failure that can be retried
      if (message.includes("Auth deletion failed") || message.includes("auth delete")) {
        setStage("failed");
        setStatusMessage("Database records processed. Auth deletion failed — you can retry.");
      } else {
        setStage("failed");
      }
    }
  };

  const handleRetry = async (token: string) => {
    setStage("retrying");
    setStatusMessage("Retrying authentication deletion...");
    setError(null);

    try {
      await retryAuthFn({
        data: {},
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setStage("completed");
      setStatusMessage("Account deletion completed successfully.");
      handleCompletion();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed");
      setStage("failed");
    }
  };

  const handleCompletion = async () => {
    toast.success("Your account has been deleted. Business records were preserved where required.");
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    setOpen(false);
    navigate({ to: "/", replace: true });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmation !== "DELETE") {
      setError("Please type DELETE to confirm.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError) {
        setError(
          loginError.message === "Invalid login credentials"
            ? "The password you entered is incorrect."
            : loginError.message,
        );
        setBusy(false);
        return;
      }

      if (!data.session) {
        setError("Could not verify your identity. Please try again.");
        setBusy(false);
        return;
      }

      // Store the fresh token from password re-authentication
      const token = data.session.access_token;
      setFreshToken(token);

      if (isRetry) {
        // Retry flow: database phase already complete, go straight to auth deletion
        await processDeletion(token);
      } else {
        // Initial flow: request then process
        await requestDeletion(token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  // Stage-based rendering
  const renderStageContent = () => {
    switch (stage) {
      case "idle":
        return (
          <form onSubmit={onSubmit} className="space-y-4 py-2">
            <DialogDescription className="text-sm">
              This action is permanent and cannot be undone. Your account and personal data will be
              deleted.
              <br />
              <strong>
                Business records (orders, submitted requests, photos, policy acceptances, affiliate
                history) will be preserved
              </strong>
              with your identity detached for legal and accounting purposes.
            </DialogDescription>
            <div className="space-y-2">
              <Label htmlFor="password">Verify your password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                placeholder="Enter your current password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmation">
                Type <span className="font-bold select-none">DELETE</span> to confirm
              </Label>
              <Input
                id="confirmation"
                required
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                disabled={busy}
                placeholder="DELETE"
                className="uppercase"
              />
            </div>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <DialogFooter className="mt-6 flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={busy}
                className="sm:flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={busy || confirmation !== "DELETE" || !password}
                className="sm:flex-1"
              >
                {busy ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Requesting...
                  </>
                ) : (
                  "Request Account Deletion"
                )}
              </Button>
            </DialogFooter>
          </form>
        );

      case "requesting":
      case "processing":
      case "auth_deleting":
      case "retrying":
        return (
          <div className="space-y-4 py-2 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-destructive" />
            <p className="text-lg font-medium">{statusMessage || "Processing..."}</p>
            <p className="text-sm text-muted-foreground">
              Please do not close this window or navigate away.
            </p>
          </div>
        );

      case "completed":
        return (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle className="mx-auto h-10 w-10 text-green-500" />
            <p className="text-lg font-medium">Account Deletion Complete</p>
            <p className="text-sm text-muted-foreground">{statusMessage}</p>
            <p className="text-xs text-muted-foreground">
              You will be redirected to the homepage shortly.
            </p>
          </div>
        );

      case "failed":
        return (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <p className="font-medium">Deletion Could Not Be Completed</p>
            </div>
            {statusMessage && <p className="text-sm text-muted-foreground">{statusMessage}</p>}
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <DialogFooter className="mt-6 flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={busy}
                className="sm:flex-1"
              >
                Close
              </Button>
              {stage === "failed" && (
                <Button
                  variant="destructive"
                  onClick={() => {
                    setStage("idle");
                    setIsRetry(true);
                    setError("Please verify your password again to retry.");
                    setConfirmation("");
                    setPassword("");
                  }}
                  disabled={busy}
                  className="sm:flex-1"
                >
                  Retry (Re-verify Password)
                </Button>
              )}
            </DialogFooter>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete Account</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Delete Account
          </DialogTitle>
        </DialogHeader>
        {renderStageContent()}
      </DialogContent>
    </Dialog>
  );
}
