"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { FiShoppingCart, FiTrash2, FiPlus, FiMinus, FiArrowRight, FiBox, FiShield, FiTruck } from "react-icons/fi";

interface CartItem {
  product_id: string;
  product_name: string;
  brand: string;
  price: number;
  dosage_form: string;
  strength: string;
  pack_size: string;
  quantity: number;
}

function getCart(): CartItem[] {
  try { return JSON.parse(localStorage.getItem("cart") || "[]"); } catch { return []; }
}

function saveCart(cart: CartItem[]) {
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setCart(getCart());
    const handler = () => setCart(getCart());
    window.addEventListener("cartUpdated", handler);
    return () => window.removeEventListener("cartUpdated", handler);
  }, []);

  function updateQuantity(productId: string, delta: number) {
    const updated = cart.map(item => item.product_id === productId ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item);
    setCart(updated);
    saveCart(updated);
  }

  function removeItem(productId: string) {
    const updated = cart.filter(item => item.product_id !== productId);
    setCart(updated);
    saveCart(updated);
  }

  function clearCart() {
    setCart([]);
    saveCart([]);
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = subtotal >= 499 ? 0 : 49;
  const total = subtotal + deliveryFee;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <main className="flex-1 max-w-5xl mx-auto px-4 py-6 sm:py-8 w-full">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <FiShoppingCart className="mx-auto text-gray-300 mb-4" size={56} />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add medicines to your cart and they&apos;ll show up here.</p>
            <Link href="/medicines" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition">
              Browse Medicines <FiArrowRight />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500">{cart.length} item{cart.length !== 1 ? "s" : ""} in cart</p>
                <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-600 font-medium">Clear Cart</button>
              </div>
              {cart.map(item => (
                <div key={item.product_id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 flex gap-4">
                  <div className="w-16 h-16 bg-emerald-50 rounded-lg flex items-center justify-center shrink-0">
                    <FiBox className="text-emerald-400" size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate">{item.product_name}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {[item.brand, item.dosage_form, item.strength, item.pack_size].filter(Boolean).join(" • ")}
                        </p>
                      </div>
                      <button onClick={() => removeItem(item.product_id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition shrink-0"><FiTrash2 size={16} /></button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-gray-200 rounded-lg">
                        <button onClick={() => updateQuantity(item.product_id, -1)} className="p-1.5 text-gray-500 hover:bg-gray-50 transition"><FiMinus size={14} /></button>
                        <span className="px-3 text-sm font-semibold text-gray-900 min-w-8 text-center">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product_id, 1)} className="p-1.5 text-gray-500 hover:bg-gray-50 transition"><FiPlus size={14} /></button>
                      </div>
                      <p className="font-bold text-gray-900">₹{(item.price * item.quantity).toFixed(0)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:sticky lg:top-24 h-fit space-y-4">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h2 className="font-bold text-gray-900 mb-4">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span></div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery</span>
                    <span>{deliveryFee === 0 ? <span className="text-green-600 font-medium">FREE</span> : `₹${deliveryFee}`}</span>
                  </div>
                  {deliveryFee > 0 && <p className="text-xs text-emerald-600">Add ₹{(499 - subtotal).toFixed(0)} more for free delivery</p>}
                  <hr />
                  <div className="flex justify-between text-base font-bold text-gray-900"><span>Total</span><span>₹{total.toFixed(0)}</span></div>
                </div>
                <button className="w-full mt-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2">
                  Proceed to Checkout <FiArrowRight size={16} />
                </button>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3 text-sm text-gray-600"><FiTruck className="text-emerald-500 shrink-0" size={16} /><span>Free delivery on orders above ₹499</span></div>
                <div className="flex items-center gap-3 text-sm text-gray-600"><FiShield className="text-emerald-500 shrink-0" size={16} /><span>100% genuine products guaranteed</span></div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
