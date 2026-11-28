import { Suspense } from "react";
import GrantsScreen from "@/components/GrantsScreen";

export default function GrantsPage() {
  return (
    <Suspense fallback={<p className="loading">Loading grants…</p>}>
      <GrantsScreen />
    </Suspense>
  );
}
