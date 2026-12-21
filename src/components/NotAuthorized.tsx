import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Shown in place of a staff-only page to anyone who isn't staff. */
export function NotAuthorized(): React.ReactElement {
  return (
    <Alert role="status" className="w-full max-w-xl mx-auto bg-muted">
      <TriangleAlert className="size-4" />
      <AlertTitle>Page not found</AlertTitle>
      <AlertDescription>What are you trying to do?</AlertDescription>
    </Alert>
  );
}
