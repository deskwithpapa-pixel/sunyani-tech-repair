import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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

export type AddedCartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  originalPrice: number | null;
  image: string | null;
  quantityAdded: number;
  quantityInCart: number;
  stock: number;
  isPreorder: boolean;
  atStockLimit: boolean;
};

export type CartAddResult = {
  added: number;
  quantityInCart: number;
  atStockLimit: boolean;
};

type CartAddOptions = {
  quiet?: boolean;
};

type CartValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (
    item: Omit<CartItem, "quantity">,
    quantity?: number,
    options?: CartAddOptions,
  ) => CartAddResult;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  lastAdded: AddedCartItem | null;
  dismissAdded: () => void;
};

const STORAGE_KEY = "iaura.cart.v1";

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [lastAdded, setLastAdded] = useState<AddedCartItem | null>(null);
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

  const dismissAdded = useCallback(() => setLastAdded(null), []);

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
      add: (item, quantity = 1, options = {}) => {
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

        if (!options.quiet) {
          setLastAdded({
            productId: item.productId,
            slug: item.slug,
            name: item.name,
            price: item.price,
            originalPrice: item.originalPrice ?? null,
            image: item.image,
            quantityAdded: added,
            quantityInCart,
            stock,
            isPreorder: item.isPreorder ?? false,
            atStockLimit: quantityInCart >= stock,
          });
        }

        return { added, quantityInCart, atStockLimit: quantityInCart >= stock };
      },
      setQuantity: (productId, quantity) => {
        const next = itemsRef.current
          .map((p) => {
            if (p.productId !== productId) return p;
            const max = Math.max(0, p.stock);
            return { ...p, quantity: Math.max(0, Math.min(quantity, max)) };
          })
          .filter((p) => p.quantity > 0);
        commit(next);
      },
      remove: (productId) => {
        const next = itemsRef.current.filter((p) => p.productId !== productId);
        commit(next);
      },
      clear: () => {
        commit([]);
        setLastAdded(null);
      },
      lastAdded,
      dismissAdded,
    };
  }, [items, lastAdded, dismissAdded]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
