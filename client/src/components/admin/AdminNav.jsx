import { NavLink } from "react-router-dom";
export default function AdminNav() {
  return (
    <nav aria-label="Admin" className="caps mb-10 flex border-b border-border">
      {["Products", "Orders"].map((label) => (
        <NavLink
          key={label}
          className="px-6 py-3 aria-[current=page]:bg-mist"
          to={"/admin/" + label.toLowerCase()}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
