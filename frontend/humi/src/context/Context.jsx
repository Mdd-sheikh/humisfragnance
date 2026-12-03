import { createContext, useState, useMemo, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { mapProduct } from "../utils/product";

export const Context = createContext(null);

const ContextProvider = ({ children }) => {

    const API_URL = import.meta.env.VITE_API_URL || "https://humisfragnance-6.onrender.com/api";  // set VITE_API_URL in .env.local to use a local backend

    const [token, setToken] = useState(localStorage.getItem("token") || null);
    const [cart, setCart] = useState({}); // { [productId]: { ...product, qty } } — local display shape
    const [products, setProducts] = useState([]); // needed to resolve cart item details
    const [wishlistIds, setWishlistIds] = useState([]); // product ids the shopper has hearted
    const [effects, setEffects] = useState(null); // { effect: "snow"|"summer"|null, intensity }
    const [season, setSeason] = useState(null); // { season: "winter"|"summer"|null, label, headline, text, ... }






    //======================================product display data ========================
   

    // =================================================== fetch all products once, so cart can look up name/price/image==========================
    const fetchProducts = async () => {
        try {
            const res = await axios.get(`${API_URL}/product/get`, { params: { limit: 200 } });
            const mapped = (res.data.products || []).map(mapProduct);
            setProducts(mapped);
        } catch (err) {
            console.error("Failed to fetch products:", err);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    // ========================================fetch user's saved cart and rehydrate local state on load/refresh============================
    const fetchCart = async () => {
        if (!token) return;
        try {
            const res = await axios.get(`${API_URL}/cart/get`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.data.success) return;

            const backendCartData = res.data.cartdata || {}; // { itemId: qty }

            const rehydrated = {};
            Object.entries(backendCartData).forEach(([itemId, qty]) => {
                const product = products.find((p) => p.id === itemId);
                if (product) {
                    rehydrated[itemId] = { ...product, qty };
                }
            });

            setCart(rehydrated);
        } catch (err) {
            console.error("Failed to load cart:", err);
        }
    };

    useEffect(() => {
        if (token && products.length > 0) {
            fetchCart();
        }
    }, [token, products]);

    // ===================================== seasonal edit (set by the owner in the admin, or by the date) ====================
    useEffect(() => {
        let cancelled = false;
        axios
            .get(`${API_URL}/settings/season`)
            .then((res) => !cancelled && res.data?.success && setSeason(res.data))
            .catch(() => {}); // no season banner if the call fails; the rest of the store is unaffected
        return () => {
            cancelled = true;
        };
    }, [API_URL]);

    // ===================================== falling effect: snow / summer sparkle (chosen in the admin) ====================
    useEffect(() => {
        let cancelled = false;
        axios
            .get(`${API_URL}/settings/effects`)
            .then((res) => !cancelled && res.data?.success && setEffects(res.data))
            .catch(() => {}); // no effect if the call fails; the store works the same without it
        return () => {
            cancelled = true;
        };
    }, [API_URL]);

    // ===================================== wishlist (hearts) — needs a login, synced with the server ==========================
    const fetchWishlist = async () => {
        if (!token) return;
        try {
            const res = await axios.get(`${API_URL}/account/wishlist`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) setWishlistIds(res.data.ids || []);
        } catch (err) {
            console.error("Failed to load wishlist:", err.response?.data?.message || err.message);
        }
    };

    useEffect(() => {
        if (token) fetchWishlist();
        else setWishlistIds([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // optimistic toggle; rolls back if the server says no
    const toggleWishlist = async (productId, openLogin) => {
        if (!token) {
            toast.info("Log in to save items to your wishlist");
            openLogin?.();
            return;
        }
        const has = wishlistIds.includes(productId);
        setWishlistIds((prev) => (has ? prev.filter((id) => id !== productId) : [productId, ...prev]));
        try {
            await axios({
                method: has ? "delete" : "post",
                url: `${API_URL}/account/wishlist/${productId}`,
                headers: { Authorization: `Bearer ${token}` },
            });
            toast.success(has ? "Removed from wishlist" : "Saved to your wishlist");
        } catch (err) {
            setWishlistIds((prev) => (has ? [productId, ...prev] : prev.filter((id) => id !== productId)));
            toast.error(err.response?.data?.message || "Couldn't update your wishlist");
        }
    };

    //========================================add to cart (optimistic local update + backend sync)====================
    const addToCart = async (product, qty) => {
        setCart((prev) => ({
            ...prev,
            [product.id]: {
                ...product,
                qty: (prev[product.id]?.qty || 0) + qty,
            },
        }));

        if (!token) {
            toast.error("Please log in to save your cart");
            return;
        }

        try {
            const res = await axios.post(
                `${API_URL}/cart/addtocart`,
                { itemId: product.id, qty },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (!res.data.success) {
                throw new Error(res.data.message || "Failed to sync cart");
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Something went wrong";
            toast.error(msg);
        }
    };

    // ===============================================================logout function===========================
    const handleLogout = () => {
        setToken(null);
        setCart({});
        setWishlistIds([]);
        localStorage.removeItem("token");
    };

    // ===================================================  update qty (local only — wire to backend later if needed================
    const updateQty = async (id, qty) => {
        const safeQty = Math.max(1, qty);

        // optimistic local update
        setCart((prev) => ({
            ...prev,
            [id]: { ...prev[id], qty: safeQty },
        }));

        if (!token) return;

        try {
            const res = await axios.put(
                `${API_URL}/cart/updatequantity`,
                { itemId: id, qty: safeQty },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (!res.data.success) {
                throw new Error(res.data.message || "Failed to update cart");
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Something went wrong";
            toast.error(msg);
        }
    };

    // ============================================== remove from cart (local only — wire to backend later if needed) ==========================
    const removeFromCart = async (id) => {
        // optimistic local update
        setCart((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
        });

        if (!token) return;

        try {
            const res = await axios.post(
                `${API_URL}/cart/removecart`,
                { itemId: id },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (!res.data.success) {
                throw new Error(res.data.message || "Failed to remove item");
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Something went wrong";
            toast.error(msg);
        }
    };

    // =============================================  derive displayable cart rows ======================================
    const cartItems = useMemo(() => {
        return Object.entries(cart).map(([id, item]) => ({
            ...item,
            id,
        }));
    }, [cart]);



    const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);        //   cart count 
    const cartTotal = cartItems.reduce((sum, i) => sum + i.qty * i.price, 0);  // cart total amout 

    const value = {
        addToCart,
        removeFromCart,
        updateQty,
        cart,
        setCart,
        cartItems,
        cartCount,
        cartTotal,
        products,
        API_URL,
        token,
        setToken,
        handleLogout,
        wishlistIds,
        setWishlistIds,
        toggleWishlist,
        fetchWishlist,
        season,
        effects,

    };

    return <Context.Provider value={value}>{children}</Context.Provider>;
};

export default ContextProvider;
