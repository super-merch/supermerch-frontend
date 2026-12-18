import PropTypes from "prop-types";
import { categoryProductsUrl, readProducts } from "@/utils/categoryRequests";
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { RETURN_GIFTS_SUBCATEGORY_ID } from "../config/returnGiftsConfig";

export const ProductsContext = createContext();

const ProductsContextProvider = ({ children }) => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL;
    const [, setGlobalDiscount] = useState(null);
    const [productsCache, setProductsCache] = useState(null);
    const [isCacheValid, setIsCacheValid] = useState(false);
    const [, setActiveFilterCategory] = useState(null);
    const [, setSidebarActiveCategory] = useState(null);
    const [, setSidebarActiveLabel] = useState(null);

    const getGlobalDiscount = async () => {
        try {
            const response = await axios.get(
                `${backendUrl}/api/add-discount/global-discount`
            );
            if (response.data.data) {
                setGlobalDiscount(response.data.data);
                return response.data.data;
            }
            return null;
        } catch (error) {
            console.error("Error fetching global discount:", error);
            return null;
        }
    };

    const [skeletonLoading, setSkeletonLoading] = useState(true);

    const [products, setProducts] = useState([]);
    const [error, setError] = useState(null);
    const [, setSelectedParamCategoryId] = useState(null);
    const [, setCurrentPage] = useState(1);
    const [shopCategory, setShopCategory] = useState(null);

    const bestSellerCacheRef = useRef({});
    const pendingBestSellerRef = useRef({});

    // Discounted products
    const discountedCacheRef = useRef({});
    const pendingDiscountedRef = useRef({});

    // Trending products
    const trendingCacheRef = useRef({});
    const pendingTrendingRef = useRef({});

    // New arrivals
    const arrivalCacheRef = useRef({});
    const pendingArrivalRef = useRef({});

    // Function to get responsive limit based on screen size
    const getResponsiveLimit = () => {
        if (typeof window !== "undefined") {
            return window.innerWidth <= 1025 ? 8 : 9;
        }
        return 9; // Default for SSR
    };

    const [paginationData, setPaginationData] = useState({
        page: 1,
        limit: getResponsiveLimit(),
        sortOption: "",
        filter: true,
        productTypeId: null,
        category: null,
        searchTerm: "",
        attributes: null,
        sendAttributes: false,
        searchTerms: [],
        expressWindow: null,
        moq: null,
        collectionSlug: null,
        collection: null,
    });
    const [, setTotalCount] = useState(0);

    const [australiaPaginationData, setAustraliaPaginationData] = useState({
        page: 1,
        limit: 9,
        sortOption: "",
        filter: true,
    });

    const getProductsFromApi = async () => {
        const params = new URLSearchParams({
            ...(paginationData.productTypeId && {
                product_type_ids: paginationData.productTypeId,
            }),
            page: paginationData.page,
            ...(paginationData.limit && { limit: paginationData.limit }),
            ...(paginationData.sortOption && { sort: paginationData.sortOption }),
            ...(paginationData.filter && { filter: paginationData.filter }),
            ...(paginationData.category && { category: paginationData.category }),
            ...(paginationData.searchTerm !== undefined && {
                searchTerm: paginationData.searchTerm,
            }),
            ...(paginationData.pricerange?.min_price != null && {
                min_price: paginationData.pricerange.min_price,
            }),
            ...(paginationData.pricerange?.max_price != null && {
                max_price: paginationData.pricerange.max_price,
            }),
            ...(paginationData.sendAttributes != null && {
                send_attributes: paginationData.sendAttributes,
            }),
            ...(paginationData.expressWindow && {
                express_window: paginationData.expressWindow,
            }),
            ...(paginationData.moq && {
                moq: paginationData.moq,
            }),
        });
        if (Array.isArray(paginationData.attributes) && paginationData.attributes.length > 0) {
            paginationData.attributes.forEach((attr) => {
                params.append("attribute_name", attr.name);
                params.append("attribute_value", attr.value);
            });
        } else if (paginationData.attributes?.name && paginationData.attributes?.value) {
            params.append("attribute_name", paginationData.attributes.name);
            params.append("attribute_value", paginationData.attributes.value);
        }

        if (
            paginationData.colors &&
            Array.isArray(paginationData.colors) &&
            paginationData.colors.length > 0
        ) {
            paginationData.colors.forEach((color) => {
                params.append("colors[]", color);
            });
        }

        let url = "";
        if (paginationData.category === "australia") {
            url = `${backendUrl}/api/australia/get-products?${params.toString()}`;
        } else if (paginationData.category === "24hr-production") {
            url = `${backendUrl}/api/24hour/get-products?${params.toString()}`;
        } else if (paginationData.category === "sales") {
            url = `${backendUrl}/api/client-products-discounted?${params.toString()}`;
        } else if (paginationData.category === "clearance") {
            url = `${backendUrl}/api/client-products-clearance?${params.toString()}`;
        } else if (paginationData.category === "allProducts") {
            url = `${backendUrl}/api/client-products?${params.toString()}`;
        } else if (paginationData.category === "search") {
            url = `${backendUrl}/api/client-products/search?${params.toString()}`;
        } else if (paginationData.category === "return-gifts") {
            // Real category filter, not a keyword hack: resolves to the
            // "Return Gifts" SubCategory (promodata type_id "PM-17",
            // "Home & Living > Hampers"), same product_type_ids mechanism as
            // every other product-type listing page. See
            // src/config/returnGiftsConfig.js for details.
            const returnGiftsParams = new URLSearchParams(params);
            returnGiftsParams.set("product_type_ids", RETURN_GIFTS_SUBCATEGORY_ID);
            url = `${backendUrl}/api/params-products?${returnGiftsParams.toString()}`;
        } else if (paginationData.category === "collection" && paginationData.collectionSlug) {
            url = `${backendUrl}/api/public/collection/${paginationData.collectionSlug}?${params.toString()}`;
        } else if (paginationData.category) {
            url = `${backendUrl}/api/client-products/category?${params.toString()}`;
        } else if (paginationData.productTypeId) {
            url = categoryProductsUrl(backendUrl, params);
        } else {
            url = `${backendUrl}/api/client-products?${params.toString()}`;
        }

        const res = await fetch(url);
        const data = await readProducts(res);

        setTotalCount(
            data.total_count ||
            data.totalCount ||
            data.item_count ||
            data.pagination?.totalCount ||
            data.meta?.total ||
            0
        );
        return data;
    };

    const { data: getProducts, isLoading: productsLoading, isFetching: productsFetching, isError: productsError, refetch: refetchProducts } = useQuery({
        queryKey: [
            paginationData.productTypeId,
            paginationData.page,
            paginationData.limit,
            paginationData.sortOption,
            paginationData.filter,
            paginationData.productTypeId,
            paginationData.category,
            paginationData.searchTerm,
            paginationData.pricerange?.min_price,
            paginationData.pricerange?.max_price,
            paginationData.colors,
            paginationData.attributes,
            paginationData.sendAttributes,
            paginationData.expressWindow,
            paginationData.moq,
            paginationData.collectionSlug,
        ],
        queryFn: () => getProductsFromApi(),
        enabled: Boolean(backendUrl),
        keepPreviousData: false,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    const getAustraliaProductsFromApi = async () => {
        const params = new URLSearchParams({
            ...(australiaPaginationData.sortOption && {
                sort: australiaPaginationData.sortOption,
            }),
            ...(australiaPaginationData.filter && {
                filter: australiaPaginationData.filter,
            }),
            page: australiaPaginationData.page,
            limit: australiaPaginationData.limit,
        });
        const response = await fetch(
            `${backendUrl}/api/australia/get-products?${params.toString()}`
        );
        const data = await response.json();
        return data;
    };

    const { data: getAustraliaProducts, isLoading: australiaProductsLoading, refetch: refetchAustraliaProducts } =
        useQuery({
            queryKey: [
                "australiaProducts",
                australiaPaginationData.sortOption,
                australiaPaginationData.filter,
                australiaPaginationData.page,
                australiaPaginationData.limit,
            ],
            queryFn: () => getAustraliaProductsFromApi(),
            enabled: true,
            refetchOnWindowFocus: false,
        });

    const [productsCategory, setProductsCategory] = useState([]);
    const [productsCategoryLoading, setProductsCategoryLoading] = useState(false);
    const fetchProductsCategory = async (
        category,
        page = 1,
        sort = "",
        limit
    ) => {
        setProductsCategoryLoading(true);
        try {
            const limitParam = limit ?? 10;
            // Fixed: Removed duplicate ? and properly formatted query string
            const response = await fetch(
                `${backendUrl}/api/client-products/category?category=${category}&page=${page}&limit=${limitParam}&sort=${sort}&filter=true`
            );

            if (!response.ok) throw new Error("Failed to fetch products");

            const data = await response.json();

            // Validate response structure
            if (!data || !data.data) {
                throw new Error("Unexpected API response structure");
            }

            setProductsCategory(data.data);
            setProductsCategoryLoading(false);
            // Uncomment if total_pages is needed
            // setTotalPages(data.total_pages);
        } catch (err) {
            console.error("Error fetching category products:", err);
            setProductsCategoryLoading(false);
            setError(err.message);
        }
    };

    const fetchProducts = async (page = 1, sort = "", limit) => {
        // Check if cache exists and is valid
        if (productsCache && isCacheValid) {
            setProducts(productsCache);
            return;
        }

        setSkeletonLoading(true);
        try {
            if (!limit) limit = 10; // Default to 100 if limit is not provided
            const response = await fetch(
                `${backendUrl}/api/client-products?page=${page}&limit=${limit}&sort=${sort}&filter=true`
            );

            if (!response.ok) throw new Error("Failed to fetch products");
            const data = await response.json();

            // Validate response structure if needed
            if (!data || !data.data) {
                setSkeletonLoading(false);
                throw new Error("Unexpected API response structure");
            }

            // Store in both products state and cache
            setProducts(data.data);
            setProductsCache(data.data);
            setIsCacheValid(true);
            setSkeletonLoading(false);

        } catch (err) {
            setError(err.message);
            setSkeletonLoading(false);
        }
    };

    const [trendingProducts, setTrendingProducts] = useState([]);
    const [trendingProductsLoading, setTrendingProductsLoading] = useState(false);

    const fetchTrendingProducts = async (page = 1, sort = "", limit) => {
        try {
            if (!limit) limit = 10; // Default to 100 if limit is not provided
            setTrendingProductsLoading(true);
            const key = `${page}_${sort}_${limit}`;

            if (trendingCacheRef.current[key]) {
                setTrendingProducts(trendingCacheRef.current[key]);
                return;
            }

            if (pendingTrendingRef.current[key]) {
                await pendingTrendingRef.current[key];
                return;
            }

            const p = (async () => {
                const response = await fetch(
                    `${backendUrl}/api/client-products-trending?page=${page}&limit=${limit}&sort=${sort}&filter=true`
                );

                if (!response.ok) throw new Error("Failed to fetch products");

                const data = await response.json();

                if (!data || !data.data) {
                    throw new Error("Unexpected API response structure");
                }

                trendingCacheRef.current[key] = data.data;
                setTrendingProducts(data.data);
            })();

            pendingTrendingRef.current[key] = p;

            try {
                await p;
            } finally {
                delete pendingTrendingRef.current[key];
            }
        } catch (err) {
            setError(err.message);
            setTrendingProductsLoading(false);
        } finally {
            setTrendingProductsLoading(false);
        }
    };

    const [arrivalProducts, setArrivalProducts] = useState([]);
    const fetchNewArrivalProducts = async (page = 1, sort = "", limit) => {
        try {
            if (!limit) limit = 10;
            const key = `${page}_${sort}_${limit}`;

            if (arrivalCacheRef.current[key]) {
                setArrivalProducts(arrivalCacheRef.current[key]);
                return;
            }

            if (pendingArrivalRef.current[key]) {
                await pendingArrivalRef.current[key];
                return;
            }

            const p = (async () => {
                const response = await fetch(
                    `${backendUrl}/api/client-products-newArrival?page=${page}&limit=${limit}&sort=${sort}&filter=true`
                );

                if (!response.ok) throw new Error("Failed to fetch products");

                const data = await response.json();

                if (!data || !data.data) {
                    throw new Error("Unexpected API response structure");
                }

                arrivalCacheRef.current[key] = data.data;
                setArrivalProducts(data.data);
            })();

            pendingArrivalRef.current[key] = p;

            try {
                await p;
            } finally {
                delete pendingArrivalRef.current[key];
            }
        } catch (err) {
            setError(err.message);
        }
    };
    const fetchMultipleDiscountedPages = async (
        maxPages = 1,
        limit = 10,
        sortOption = "",
        startPage = 1
    ) => {
        const allProducts = [];
        let currentPage = startPage;
        const endPage = startPage + maxPages - 1;

        try {
            while (currentPage <= endPage) {
                const response = await fetch(
                    `${import.meta.env.VITE_BACKEND_URL
                    }/api/client-products-discounted?page=${currentPage}&limit=${limit}&sort=${sortOption}&filter=true`
                );

                if (!response.ok) break;

                const data = await response.json();

                if (data && data.data && data.data.length > 0) {
                    allProducts.push(...data.data);
                    if (currentPage >= data.total_pages) break;

                    currentPage++;
                } else {
                    break;
                }
            }

            return allProducts;
        } catch (error) {
            console.error("Error fetching multiple arrival pages:", error);
            return allProducts;
        }
    };
    const [discountedProducts, setDiscountedProducts] = useState([]);
    const [discountedProductsLoading, setDiscountedProductsLoading] = useState(false);
    const fetchDiscountedProducts = async (page = 1, sort = "", limit) => {
        setDiscountedProductsLoading(true);
        try {
            if (!limit) limit = 10;
            const key = `${page}_${sort}_${limit}`;

            if (discountedCacheRef.current[key]) {
                setDiscountedProducts(discountedCacheRef.current[key]);
                return;
            }

            if (pendingDiscountedRef.current[key]) {
                await pendingDiscountedRef.current[key];
                return;
            }

            const p = (async () => {
                const response = await fetch(
                    `${backendUrl}/api/client-products-discounted?page=${page}&limit=${limit}&sort=${sort}&filter=true`
                );

                if (!response.ok) throw new Error("Failed to fetch products");

                const data = await response.json();

                if (!data || !data.data) {
                    throw new Error("Unexpected API response structure");
                }

                discountedCacheRef.current[key] = data.data;
                setDiscountedProducts(data.data);
            })();

            pendingDiscountedRef.current[key] = p;

            try {
                await p;
            } finally {
                delete pendingDiscountedRef.current[key];
                setDiscountedProductsLoading(false);
            }
        } catch (err) {
            setError(err.message);
            setDiscountedProductsLoading(false);
        }
    };

    const [bestSellerProducts, setBestSellerProducts] = useState([]);
    const fetchBestSellerProducts = async (page = 1, sort = "", limit) => {
        try {
            if (!limit) limit = 10;
            const key = `${page}_${sort}_${limit}`;

            if (bestSellerCacheRef.current[key]) {
                setBestSellerProducts(bestSellerCacheRef.current[key]);
                return;
            }
            if (pendingBestSellerRef.current[key]) {
                await pendingBestSellerRef.current[key];
                return;
            }

            // Create promise and store in pending map (dedupe)
            const p = (async () => {
                const response = await fetch(
                    `${backendUrl}/api/client-products-bestSellers?page=${page}&limit=${limit}&sort=${sort}&filter=true`
                );

                if (!response.ok) throw new Error("Failed to fetch products");

                const data = await response.json();

                if (!data || !data.data) {
                    throw new Error("Unexpected API response structure");
                }
                bestSellerCacheRef.current[key] = data.data;
                setBestSellerProducts(data.data);
            })();

            pendingBestSellerRef.current[key] = p;

            try {
                await p;
            } finally {
                delete pendingBestSellerRef.current[key];
            }
        } catch (err) {
            setError(err.message);
        }
    };

    const [, setParamProducts] = useState([]);

    const [v1categories, setV1categories] = useState([]);
    // ********************************************************************v1 categories
    const fetchV1Categories = useCallback(async () => {
        try {
            const response = await fetch(`${backendUrl}/api/v1-categories`);
            if (!response.ok) {
                const errorBody = await response.json().catch(() => null);
                throw new Error(
                    errorBody?.error ||
                    errorBody?.message ||
                    "Failed to fetch categories",
                );
            }

            const data = await response.json();

            if (!data || !data.data) {
                throw new Error("Unexpected API response structure");
            }

            const apiCategories = Array.isArray(data.data) ? data.data : [];
            setV1categories(apiCategories);
            return apiCategories;
        } catch (err) {
            console.log("Error fetching products:", err);
            setV1categories([]);
            setError(err.message);
        }
    }, [backendUrl]);

    const [discountPromo, setDiscountPromo] = useState([]);
    const [totalDiscount, setTotalDiscount] = useState({});
    const [totalMargin, setTotalMargin] = useState({});

    // AppContext.jsx
    // ADD MARGIN API

    const [marginApi, setMarginApi] = useState({});

    const marginAdd = async () => {
        try {
            const aToken = localStorage.getItem("aToken");
            if (!aToken) {
                setMarginApi({});
                return;
            }

            const { data } = await axios.get(
                `${backendUrl}/api/product-margin/list-margin`,
                { headers: { atoken: aToken } }
            );

            if (data.success && Array.isArray(data.margins)) {
                const marginMap = {};
                data.margins.forEach((item) => {
                    marginMap[item.productId] = {
                        marginFlat: item.margin,
                        baseMarginPrice: item.marginPrice,
                    };
                });

                setMarginApi(marginMap);
            } else {
                setMarginApi({});
            }
        } catch (error) {
            const status = error?.response?.status;
            if (status === 400 || status === 401 || status === 403) {
                setMarginApi({});
                return;
            }
            console.error("Failed to fetch product margins:", error);
            setMarginApi({});
        }
    };

    useEffect(() => {
        if (!products.length) return;

        const fetchEffectivePricing = async () => {
            try {
                const payload = products
                    .filter((p) => p.meta?.id)
                    .map((p) => ({ productId: p.meta.id }));

                if (!payload.length) return;

                const { data } = await axios.post(
                    `${backendUrl}/api/add-discount/effective-bulk`,
                    { products: payload }
                );

                if (data.success && data.data) {
                    const discountMap = {};
                    const marginMap = {};
                    for (const [pid, vals] of Object.entries(data.data)) {
                        if (vals.discount) discountMap[pid] = vals.discount;
                        if (vals.margin) marginMap[pid] = vals.margin;
                    }
                    setTotalDiscount(discountMap);
                    setTotalMargin(marginMap);
                }
            } catch (error) {
                console.error("Error fetching effective pricing:", error);
            }
        };

        fetchEffectivePricing();
    }, [products]);

    const value = useMemo(
        () => ({
            paginationData,
            setPaginationData,
            getProducts,
            productsLoading,
            productsFetching,
            productsError,
            refetchProducts,

            products,
            setProducts,
            fetchProducts,

            productsCategory,
            setProductsCategory,
            productsCategoryLoading,
            fetchProductsCategory,
            categoryProducts: productsCategory,
            setCategoryProducts: setProductsCategory,

            trendingProducts,
            trendingProductsLoading,
            fetchTrendingProducts,

            discountedProducts,
            fetchDiscountedProducts,
            fetchMultipleDiscountedPages,
            discountedProductsLoading,
            setDiscountedProductsLoading,

            arrivalProducts,
            fetchNewArrivalProducts,

            bestSellerProducts,
            fetchBestSellerProducts,

            v1categories,
            fetchV1Categories,

            shopCategory,
            setShopCategory,
            setCurrentPage,
            setSelectedParamCategoryId,
            setActiveFilterCategory,
            setSidebarActiveCategory,
            setSidebarActiveLabel,
            setParamProducts,

            discountPromo,
            setDiscountPromo,
            totalDiscount,
            totalMargin,
            getGlobalDiscount,

            marginApi,
            marginAdd,

            australiaPaginationData,
            setAustraliaPaginationData,
            getAustraliaProducts,
            australiaProductsLoading,
            refetchAustraliaProducts,

            error,
            skeletonLoading,
        }),
        [
            paginationData,
            getProducts,
            productsLoading,
            productsFetching,
            productsError,
            refetchProducts,

            products,
            fetchProducts,

            productsCategory,
            productsCategoryLoading,
            fetchProductsCategory,

            trendingProducts,
            trendingProductsLoading,
            fetchTrendingProducts,

            discountedProducts,
            fetchDiscountedProducts,
            fetchMultipleDiscountedPages,

            arrivalProducts,
            fetchNewArrivalProducts,

            bestSellerProducts,
            fetchBestSellerProducts,

            v1categories,
            fetchV1Categories,

            shopCategory,
            setShopCategory,
            setCurrentPage,
            setSelectedParamCategoryId,
            setActiveFilterCategory,
            setSidebarActiveCategory,
            setSidebarActiveLabel,
            setParamProducts,

            discountPromo,
            setDiscountPromo,
            totalDiscount,
            totalMargin,
            getGlobalDiscount,

            marginApi,
            marginAdd,

            australiaPaginationData,
            getAustraliaProducts,
            australiaProductsLoading,
            refetchAustraliaProducts,

            error,
            skeletonLoading,
        ]
    );
    return (
        <ProductsContext.Provider value={value}>
            {children}
        </ProductsContext.Provider>
    );
};

ProductsContextProvider.propTypes = {
  children: PropTypes.node,
};
export { ProductsContextProvider };
