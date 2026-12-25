// Estate engraving that fades in from the page above (used at the top of the footer)
export default function Estate({ className = "" }) {
  return (
    <img
      src="/estate.jpg"
      alt=""
      width="2172"
      height="724"
      loading="lazy"
      decoding="async"
      className={`block w-full object-cover object-bottom [mask-image:linear-gradient(to_bottom,transparent_0%,black_40%)] ${className}`}
    />
  );
}
