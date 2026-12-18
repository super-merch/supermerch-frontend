import PropTypes from "prop-types";
import ProductCard from "./ProductCard";

const RecommendationsStrip = ({
  title = "Recommended Products",
  products = [],
  loading = false,
  className = "",
  maxItems = 4,
  emptyMessage = "",
  keepVisibleWhenEmpty = false,
}) => {
  if (loading) {
    return (
      <div className={`mt-6 ${className}`}>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">{title}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: maxItems }).map((_, idx) => (
            <div
              key={idx}
              className="h-[320px] rounded-lg border border-gray-200 bg-gray-100 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!products.length) {
    if (!keepVisibleWhenEmpty) return null;

    return (
      <div className={`mt-6 ${className}`}>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">{title}</h3>
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-sm text-gray-600">
          {emptyMessage || "Recommendations will appear here once the cart has valid product seeds."}
        </div>
      </div>
    );
  }

  return (
    <div className={`mt-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-3">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.slice(0, maxItems).map((product) => (
          <ProductCard
            key={product?.meta?.id || product?._id}
            product={product}
            favSet={new Set()}
          />
        ))}
      </div>
    </div>
  );
};

RecommendationsStrip.propTypes = {
  title: PropTypes.node,
  products: PropTypes.arrayOf(PropTypes.object),
  loading: PropTypes.bool,
  className: PropTypes.string,
  maxItems: PropTypes.number,
  emptyMessage: PropTypes.node,
  keepVisibleWhenEmpty: PropTypes.bool,
};

export default RecommendationsStrip;
