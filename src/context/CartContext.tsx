"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CartItem, Product } from "@/types";

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  selectedProduct: Product | null;
  searchableProducts: Product[];
  setSearchableProducts: (products: Product[]) => void;
  totalItems: number;
  subtotal: number;
  openCart: () => void;
  closeCart: () => void;
  openProductDetails: (product: Product) => void;
  closeProductDetails: () => void;
  addToCart: (product: Product, size?: string, quantity?: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, delta: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchableProducts, setSearchableProducts] = useState<Product[]>([]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const openProductDetails = useCallback((product: Product) => setSelectedProduct(product), []);
  const closeProductDetails = useCallback(() => setSelectedProduct(null), []);

  const addToCart = useCallback((product: Product, size?: string, quantity = 1) => {
    const resolvedSize = size || product.sizes[0] || "Free Size";
    setItems((prev) => {
      const idx = prev.findIndex(
        (entry) => entry.product.id === product.id && entry.size === resolvedSize
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + quantity,
        };
        return updated;
      }
      return [...prev, { product, size: resolvedSize, quantity }];
    });
    setIsCartOpen(true);
  }, []);

  const removeFromCart = useCallback((productId: string, size: string) => {
    setItems((prev) =>
      prev.filter((entry) => !(entry.product.id === productId && entry.size === size))
    );
  }, []);

  const updateQuantity = useCallback((productId: string, size: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((entry) => {
          if (entry.product.id === productId && entry.size === size) {
            return { ...entry, quantity: entry.quantity + delta };
          }
          return entry;
        })
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isCartOpen,
      selectedProduct,
      searchableProducts,
      setSearchableProducts,
      totalItems,
      subtotal,
      openCart,
      closeCart,
      openProductDetails,
      closeProductDetails,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      isCartOpen,
      selectedProduct,
      searchableProducts,
      totalItems,
      subtotal,
      openCart,
      closeCart,
      openProductDetails,
      closeProductDetails,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
