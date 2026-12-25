// Estate engraving that fades in from the page above (used at the top of the footer)
export default function Estate({ className = "" }) {
  return (
    <img
      src="/estate.webp"
      alt=""
      width="1600"
      height="533"
      loading="lazy"
      decoding="async"
      className={`block w-full object-cover object-bottom [mask-image:linear-gradient(to_bottom,transparent_0%,black_40%)] ${className}`}
    />
  );
}
