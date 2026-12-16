import React from "react";
import { useLocation } from "react-router-dom";
import { getShopSeoContext } from "../utils/shopSeo";
import { getCategorySeo } from "../utils/categorySeo";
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

const ShopPage = ({ category, general }) => {
  const { search } = useLocation();
  const selected = general ? getCategorySeo(getShopSeoContext(search).entityId) : null;
  return (
    <div className="bg-gray-100">
      {general && !selected ? (
        <GeneralShopPage />
      ) : (
        <div>
          <Breadcrumb />
          {selected && (
            <h1 className="Mycontainer mb-6 text-2xl font-semibold text-gray-900 md:text-3xl">
              {selected.heading}
            </h1>
          )}
          <Cards category={category} />
          <div className="mt-10 bg-primary/10 py-10">
            <ShopOurBestSellers />
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopPage;
