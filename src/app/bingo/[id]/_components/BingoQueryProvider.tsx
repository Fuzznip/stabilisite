"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function BingoQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Per mount: a module-level client would be shared by every visitor the
  // server renders for.
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
