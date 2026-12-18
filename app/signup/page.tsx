import { Suspense } from "react";
import { AuthScreen } from "@/src/components/auth/AuthScreen";

async function SignupContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthScreen
      initialMode="signup"
      nextPath={params.next}
      initialError={params.error}
    />
  );
}

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <SignupContent searchParams={searchParams} />
    </Suspense>
  );
}
