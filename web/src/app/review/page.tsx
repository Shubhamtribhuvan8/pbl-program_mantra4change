import { Suspense } from "react";
import ReviewScreen from "@/components/ReviewScreen";

export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="loading">Loading review…</p>}>
      <ReviewScreen />
    </Suspense>
  );
}
