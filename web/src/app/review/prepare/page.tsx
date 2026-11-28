import { Suspense } from "react";
import PrepareScreen from "@/components/PrepareScreen";

export default function PreparePage() {
  return (
    <Suspense fallback={<p className="loading">Loading the discussion brief…</p>}>
      <PrepareScreen />
    </Suspense>
  );
}
