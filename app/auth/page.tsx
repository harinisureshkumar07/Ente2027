import { Suspense } from "react";
import { AuthScreen, AuthMode } from "@/src/components/auth/AuthScreen";

const VALID_MODES = new Set<AuthMode>([
  "login",
  "signup",
  "forgot",
  "check-email",
  "reset",
  "reset-success",
]);

async function AuthContent({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const initialMode: AuthMode =
    params.mode && VALID_MODES.has(params.mode as AuthMode)
      ? (params.mode as AuthMode)
      : "login";

  return (
    <AuthScreen
      initialMode={initialMode}
      nextPath={params.next}
      initialError={params.error}
    />
  );
}

export default function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AuthContent searchParams={searchParams} />
    </Suspense>
  );
}
