export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-semibold">Login</h1>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        Login form connected to POST /api/auth/login (Phase 3).
      </p>
    </section>
  );
}
