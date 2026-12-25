import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Input from "./ui/Input.jsx";
import Button from "./ui/Button.jsx";
import ErrorMessage from "./ui/ErrorMessage.jsx";
import Estate from "./layout/Estate.jsx";
export default function AuthForm({ register }) {
  const auth = useAuth();
  const { state } = useLocation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const from = state?.from;
  if (auth.isAuthenticated)
    return (
      <Navigate
        replace
        to={pending && typeof from === "string" && /^\/(?![/\\])/.test(from) ? from : "/"}
      />
    );
  async function submit(e) {
    e.preventDefault();
    if (pending) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.email = data.email.trim();
    if (register) {
      data.name = data.name.trim();
      if (!data.name) return setError("Enter your name.");
      if (data.password.length < 8) return setError("Use at least 8 characters for your password.");
    }
    setPending(true);
    setError("");
    try {
      await (register ? auth.register : auth.login)(data);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }
  return (
    <section className="account-page mx-auto flex w-full max-w-page flex-col justify-between bg-bg-linen pt-14 md:pt-section">
      <form
        className="mx-auto w-full max-w-lg space-y-4 px-gutter pb-12 text-center md:pb-6 [&_input]:h-14 [&_input]:px-5 [&_input]:placeholder:uppercase [&_input]:placeholder:tracking-caps [&_input]:placeholder:text-label"
        onSubmit={submit}
      >
        <h1 className="mb-10 text-display-lg md:text-6xl">
          {register ? "Create account" : "Login"}
        </h1>
        {register && (
          <Input required name="name" autoComplete="name" placeholder="Name" aria-label="Name" />
        )}
        <Input
          required
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Email"
          aria-label="Email"
        />
        <Input
          required
          type="password"
          name="password"
          autoComplete={register ? "new-password" : "current-password"}
          placeholder={register ? "Password (8 characters minimum)" : "Password"}
          aria-label="Password"
        />
        {error && <ErrorMessage message={error} />}
        <Button type="submit" variant="mist" disabled={pending || auth.isLoading}>
          {pending ? "Please wait…" : register ? "Create account" : "Sign in"}
        </Button>
        <Link
          className="mt-8 block underline underline-offset-4"
          state={state}
          to={register ? "/login" : "/register"}
        >
          {register ? "Sign in instead" : "Create account"}
        </Link>
      </form>
      <Estate />
    </section>
  );
}
