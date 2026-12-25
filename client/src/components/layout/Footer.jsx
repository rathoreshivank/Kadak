import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCartUI } from "../../context/CartUIContext.jsx";
import BrandLogo from "./BrandLogo.jsx";
import Estate from "./Estate.jsx";

const link = "hover:text-ink hover:underline hover:underline-offset-4";

function Column({ title, children }) {
  return (
    <div>
      <h3 className="font-sans text-xs font-bold uppercase tracking-caps text-ink">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const { user, isAdmin } = useAuth();
  const { openCart } = useCartUI();

  return (
    <footer className="mx-auto w-full max-w-page text-ink">
      {/* Estate engraving fades in from the page, then stitches into the footer with mist scallops */}
      <div className="relative bg-gradient-to-b from-transparent to-bg-linen">
        <Estate className="aspect-[5/2] max-h-[320px] sm:aspect-[4/1]" />
        <div aria-hidden="true" className="scallop-bumps absolute inset-x-0 -bottom-px h-3" />
      </div>

      <div className="bg-mist">
        <div className="page-shell relative">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-4 md:grid-cols-6 md:gap-x-8 md:py-14">
            <div className="col-span-2 sm:col-span-4 md:col-span-2 md:pr-6">
              <Link to="/" aria-label="Kadak home" className="inline-block hover:opacity-85">
                <BrandLogo />
              </Link>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-soft">
                Single-estate Indian coffees and small-lot teas, roasted fresh and packed to order.
              </p>
              <p className="mt-5 text-xs font-medium uppercase tracking-caps text-ink-soft">
                Roasted &amp; packed in India
              </p>
            </div>

            <Column title="Coffee">
              <li><Link to="/shop?category=coffee" className={link}>All Coffee</Link></li>
              <li><Link to="/shop?category=coffee&roastLevel=Light" className={link}>Light Roast</Link></li>
              <li><Link to="/shop?category=coffee&roastLevel=Medium" className={link}>Medium Roast</Link></li>
              <li><Link to="/shop?category=coffee&roastLevel=Dark" className={link}>Dark Roast</Link></li>
            </Column>

            <Column title="Tea & Chai">
              <li><Link to="/shop?category=tea" className={link}>All Teas</Link></li>
              <li><Link to="/shop?category=tea&teaType=Masala+Chai" className={link}>Masala Chai</Link></li>
              <li><Link to="/shop?category=tea&teaType=Black" className={link}>Black Tea</Link></li>
              <li><Link to="/shop?category=tea&teaType=Green,Oolong" className={link}>Green &amp; Oolong</Link></li>
            </Column>

            <Column title="Discover">
              <li><Link to="/shop" className={link}>Shop All</Link></li>
              <li><Link to="/shop?sort=popular" className={link}>Bestsellers</Link></li>
              <li><Link to="/shop?sort=newest" className={link}>New Arrivals</Link></li>
              <li><Link to="/shop?inStock=true" className={link}>In Stock Now</Link></li>
            </Column>

            <Column title="Account">
              {user ? (
                <>
                  <li><Link to="/orders" className={link}>My Orders</Link></li>
                  {isAdmin && (
                    <li><Link to="/admin/products" className={link}>Admin Panel</Link></li>
                  )}
                </>
              ) : (
                <>
                  <li><Link to="/login" className={link}>Sign In</Link></li>
                  <li><Link to="/register" className={link}>Create Account</Link></li>
                </>
              )}
              <li>
                <button type="button" onClick={openCart} className={`text-left ${link}`}>
                  Shopping Cart
                </button>
              </li>
            </Column>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-ink/15 py-6 text-xs text-ink-soft sm:flex-row sm:items-center">
            <p>&copy; 2026 Kadak Coffee &amp; Chai. All rights reserved.</p>
            <p>Online payments (Razorpay) &middot; Cash on Delivery</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
