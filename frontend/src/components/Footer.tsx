import Link from "next/link";
import { FiPhone, FiMail, FiMapPin } from "react-icons/fi";

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <img src="/logo-mini.png" alt="Bharath Pharmacy" className="w-10 h-10 object-contain" />
              <img src="/logo-name.png" alt="Bharath Pharmacy" className="h-10 object-contain block" />
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              Your trusted online pharmacy. Get genuine medicines delivered to your doorstep at the best prices.
              Licensed & verified by the government of India.
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <FiMapPin size={14} className="shrink-0" />
              <span>Chennai, Tamil Nadu, India</span>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-white font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2.5">
              {[
                { label: "Browse Medicines", href: "/medicines" },
                { label: "Health Products", href: "/medicines?category=health" },
                { label: "Upload Prescription", href: "/prescription" },
                { label: "My Orders", href: "/profile?tab=orders" },
                { label: "Track Order", href: "/profile?tab=orders" },
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-gray-400 hover:text-emerald-400 transition">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Information */}
          <div>
            <h4 className="text-white font-semibold mb-4">Information</h4>
            <ul className="space-y-2.5">
              {[
                { label: "About Us", href: "/about" },
                { label: "Privacy Policy", href: "/privacy" },
                { label: "Terms & Conditions", href: "/terms" },
                { label: "Return Policy", href: "/returns" },
                { label: "FAQ", href: "/faq" },
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-gray-400 hover:text-emerald-400 transition">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-sm text-gray-400">
                <FiPhone size={16} className="text-emerald-500 shrink-0" />
                <span>+91 95667 65433</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-gray-400">
                <FiMail size={16} className="text-emerald-500 shrink-0" />
                <span>manager@bharathpharmacy-bp.com</span>
              </li>
            </ul>
            <div className="mt-6">
              <h5 className="text-white text-sm font-medium mb-3">Business Hours</h5>
              <p className="text-sm text-gray-400">Mon - Sat: 8:00 AM - 10:00 PM</p>
              <p className="text-sm text-gray-400">Sun: 9:00 AM - 6:00 PM</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-500">&copy; {new Date().getFullYear()} Bharath Pharmacy. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>For Help: krishnavijay.gkv@gmail.com</span>
            <span>GSTIN: 36XXXXX1234XYZX</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
