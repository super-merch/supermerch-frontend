import PropTypes from "prop-types";
import useSeoMeta from "../hooks/useSeoMeta";
import { useLocation } from "react-router-dom";
import { getShopSeoContext } from "../utils/shopSeo";
import { categoryHeading, getCategorySeo } from "../utils/categorySeo";
import Breadcrumb from "../components/shared/Breadcrumb";
import Cards from "../components/shop/Cards";
import ShopOurBestSellers from "@/components/Home/ProducsTabs/ShopOurBestSellers";
import CategoryGrid from "../components/shop/CategoryGrid";
import banner from "@/assets/summer.jpg";
const GeneralShopPage = () => {
  return (
    <div>
      {/* Category Grid */}
      <CategoryGrid />
      <img src={banner} alt="Home" className="w-full h-2/3 my-12" />

      <div className="mt-10 bg-primary/10 py-10">
        <ShopOurBestSellers />
      </div>
    </div>
  );
};

const CategoryHeading = ({ id, fallback }) => {
  const { seoData, resolved } = useSeoMeta("category", id);
  const initial = typeof document !== "undefined" && document.querySelector('meta[name="category-title"]');
  const initialTitle = initial?.dataset?.category === id ? initial.content : null;
  return (
    <h1 className="Mycontainer mb-6 text-2xl font-semibold text-gray-900 md:text-3xl">
      {categoryHeading(fallback, resolved ? seoData?.metaTitle : initialTitle)}
    </h1>
  );
};

CategoryHeading.propTypes = { id: PropTypes.string.isRequired, fallback: PropTypes.string.isRequired };

const ShopPage = ({ category, general }) => {
  const { search } = useLocation();
  const id = getShopSeoContext(search).entityId;
  const selected = general ? getCategorySeo(id) : null;
  return (
    <div className="bg-gray-100">
      {general && !selected ? (
        <GeneralShopPage />
      ) : (
        <div>
          <Breadcrumb />
          {selected && <CategoryHeading key={id} id={id} fallback={selected.heading} />}
          <Cards category={category} />
          <div className="mt-10 bg-primary/10 py-10">
            <ShopOurBestSellers />
          </div>
        </div>
      )}
    </div>
  );
};

ShopPage.propTypes = { category: PropTypes.string, general: PropTypes.bool };

export default ShopPage;
