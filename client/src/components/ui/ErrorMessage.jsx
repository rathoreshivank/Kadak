export default function ErrorMessage({ message = "Something went wrong." }) {
  return (
    <div role="alert" className="border border-border bg-bg-warm px-4 py-3 text-sold-out">
      {message}
    </div>
  );
}
