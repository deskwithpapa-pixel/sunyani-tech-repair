import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number | null;
  image: string | null;
  quantity: number;
  stock: number;
  isPreorder?: boolean;
};

export type CartAddResult = {
  added: number;
  quantityInCart: number;
  atStockLimit: boolean;
};

type CartValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => CartAddResult;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "iaura.cart.v1";

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const itemsRef = useRef<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        itemsRef.current = parsed;
        setItems(parsed);
      }
    } catch {
      /* ignore malformed storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const value = useMemo<CartValue>(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((n, i) => n + i.quantity * i.price, 0);

    const commit = (next: CartItem[]) => {
      itemsRef.current = next;
      setItems(next);
    };

    return {
      items,
      count,
      subtotal,
      add: (item, quantity = 1) => {
        const current = itemsRef.current;
        const existing = current.find((p) => p.productId === item.productId);
        const currentQuantity = existing?.quantity ?? 0;
        const stock = Math.max(0, Math.floor(Number.isFinite(item.stock) ? item.stock : 0));
        const requested = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;

        if (stock <= 0) {
          return { added: 0, quantityInCart: currentQuantity, atStockLimit: true };
        }

        const quantityInCart = Math.min(currentQuantity + requested, stock);
        const added = quantityInCart - currentQuantity;

        if (added <= 0) {
          return { added: 0, quantityInCart: currentQuantity, atStockLimit: true };
        }

        const next = existing
          ? current.map((p) =>
              p.productId === item.productId ? { ...p, ...item, quantity: quantityInCart } : p,
            )
          : [...current, { ...item, quantity: quantityInCart }];

        commit(next);

        return { added, quantityInCart, atStockLimit: quantityInCart >= stock };
      },
      setQuantity: (productId, quantity) => {
        const item = itemsRef.current.find((p) => p.productId === productId);
        const next = itemsRef.current
          .map((p) => {
            if (p.productId !== productId) return p;
            const max = Math.max(0, p.stock);
            return { ...p, quantity: Math.max(0, Math.min(quantity, max)) };
          })
          .filter((p) => p.quantity > 0);
        if (item && quantity <= 0) {
          toast.success(`${item.name} removed from your basket`);
        }
        commit(next);
      },
      remove: (productId) => {
        const item = itemsRef.current.find((p) => p.productId === productId);
        const next = itemsRef.current.filter((p) => p.productId !== productId);
        if (item) {
          toast.success(`${item.name} removed from your basket`);
        }
        commit(next);
      },
      clear: () => {
        commit([]);
      },
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
