import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mx-auto w-full max-w-page bg-mist">
      <div className="page-shell">
        <div className="grid grid-cols-2 gap-7 py-12 md:gap-10 md:py-14 text-ink md:grid-cols-4">
          <div className="col-span-2">
            <Link
              to="/"
              className="font-display text-[1.875rem] font-normal uppercase leading-tight tracking-[0.06em] text-ink"
            >
              Kadak
            </Link>
            <p className="mt-4 text-label font-semibold uppercase tracking-caps text-ink">
              Coffee &amp; Chai
            </p>
            <p className="mt-4 max-w-sm text-label uppercase leading-relaxed tracking-[0.08em] text-ink-soft">
              Single-origin coffee and Indian teas, brewed simply.
            </p>
            <p className="mt-6 text-label uppercase tracking-[0.08em] text-ink-soft">
              Copyright &copy; 2026 Kadak
            </p>
          </div>

          <div>
            <h3 className="font-sans text-nav font-semibold uppercase tracking-caps text-ink">
              Shop Online
            </h3>
            <ul className="mt-5 space-y-3 text-[0.9375rem] text-ink-soft">
              <li>
                <Link to="/shop" className="hover:opacity-65">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/shop?category=coffee" className="hover:opacity-65">
                  Coffee
                </Link>
              </li>
              <li>
                <Link to="/shop?category=tea" className="hover:opacity-65">
                  Tea
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-nav font-semibold uppercase tracking-caps text-ink">
              Account
            </h3>
            <ul className="mt-5 space-y-3 text-[0.9375rem] text-ink-soft">
              <li>
                <Link to="/login" className="hover:opacity-65">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:opacity-65">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:opacity-65">
                  My Orders
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
