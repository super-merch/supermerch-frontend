import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaCheck } from "react-icons/fa";
import { addToCart } from "../../../redux/slices/cartSlice";
import { FaMoneyBill1Wave } from "react-icons/fa6";
import { getCleanArtworkName } from "@/utils/productUtils";

const OrderSummary = ({
  rawPerUnit,
  discountedUnitPrice,
  discountPct,
  currentQuantity,
  currentPrice,
  setShowQuoteForm,
  productId,
  product,
  priceGroups,
  perUnitWithMargin,
  selectedColor,
  selectedPrintMethod,
  logoColor,
  selectedSize,
  selectedFile,
  deliveryDate,
  freightFee,
  userEmail,
  setupFee,
  selectedAdminCustomization,
  selectedPosition,
  customizationFile,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleBuySample = async () => {
    if (perUnitWithMargin <= 0) {
      toast.error("Pricing not available for this product.");
      return;
    }
    // Convert customizationFile to base64 for Redux serialization
    let customizationFileData = null;
    if (selectedAdminCustomization && customizationFile) {
      try {
        const base64Result = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(customizationFile);
        });
        customizationFileData = {
          preview: base64Result,
          name: customizationFile.name,
          type: customizationFile.type,
        };
        const artworkKey = `sm_artwork_${productId}_${selectedAdminCustomization.method._id}`;
        try {
          localStorage.setItem(artworkKey, JSON.stringify(customizationFileData));
        } catch (storageErr) {
          console.warn("Could not store artwork in localStorage (quota?):", storageErr);
        }
      } catch (err) {
        console.error("Error converting customization file:", err);
      }
    }

    dispatch(
      addToCart({
        id: productId,
        name: product.name,
        image: product.images?.[0] || "",
        basePrices:
          priceGroups.find((g) => g.base_price)?.base_price?.price_breaks || [],
        price: perUnitWithMargin,
        discountPct,
        totalPrice: perUnitWithMargin * 1,
        code: product.code,
        color: selectedColor,
        quantity: 1,
        print: selectedPrintMethod?.description || "",
        logoColor: logoColor,
        size: selectedSize,
        setupFee: 0,
        dragdrop: selectedFile,
        deliveryDate,
        priceBreaks: selectedPrintMethod?.price_breaks || [],
        printMethodKey: selectedPrintMethod?.key || "",
        freightFee: freightFee,
        userEmail: userEmail || "guest@gmail.com",
        sample: true,
        adminCustomization: selectedAdminCustomization
          ? {
              methodId: selectedAdminCustomization.method._id,
              applicationMethod: selectedAdminCustomization.method.applicationMethod,
              applicationType: selectedAdminCustomization.method.applicationType,
              setupCharge: selectedAdminCustomization.method.setupCharge,
              position: selectedPosition
                ? {
                    positionId: selectedPosition._id,
                    positionName: selectedPosition.positionName,
                    priceAdjustment: Number(selectedPosition.pricePerApplication ?? selectedPosition.priceAdjustment ?? 0),
                    pricePerApplication: Number(selectedPosition.pricePerApplication ?? selectedPosition.priceAdjustment ?? 0),
                  }
                : null,
              customizationFile: customizationFileData,
            }
          : null,
      }),
    );

    navigate("/cart");
  };

  return (
    <div className="w-full">
      {/* Consolidated Order Summary */}
      <div className="bg-white rounded-lg border border-primary shadow-sm ">
        {/* Header */}
        <div className="px-6 py-5 border-b border-primary bg-white rounded-t-md">
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            <div>
              <p className="text-xs font-medium text-gray-600 tracking-wide">
                Per unit <br />{" "}
                <span className="text-gray-500">(excl GST)</span>
              </p>
              <div className="flex items-baseline gap-2">
                {discountPct > 0 && (
                  <span className="text-sm text-gray-500 line-through">
                    ${rawPerUnit?.toFixed(2)}
                  </span>
                )}
                <p className="sm:text-2xl text-xl font-bold text-smallHeader">
                  $
                  {discountedUnitPrice.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              {discountPct > 0 && (
                <span className="mt-2 inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700 ring-1 ring-inset ring-green-200">
                  Save {Math.round(discountPct)}%
                </span>
              )}
            </div>
            <div className="text-right flex flex-col">
              <span className="text-xs font-medium text-gray-600 tracking-wide">
                Total
              </span>{" "}
              <span className="text-gray-500 text-sm">
                {currentQuantity} units
              </span>
              <div className="flex items-center justify-end gap-2">
                <p className="sm:text-2xl text-xl font-extrabold text-smallHeader">
                  $
                  {currentPrice.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Order Details */}
        <div className="px-6 py-2 rounded-lg">
          {/* Action Buttons */}
          <div className="space-y-3 mt-2">
            <div
              onClick={() =>
                setShowQuoteForm?.({ state: true, from: "quoteButton" })
              }
              className="flex items-center justify-center gap-2 py-2 text-primary cursor-pointer border border-primary transition-all duration-300 rounded-sm hover:shadow-md"
            >
              <FaMoneyBill1Wave className="text-primary" />
              <button className="text-sm">Get Express Quote</button>
            </div>
            <div
              onClick={perUnitWithMargin <= 0 ? null : handleBuySample}
              className={`flex items-center justify-center gap-2 py-2 mt-2 text-white rounded-sm transition-all duration-300 ${
                perUnitWithMargin <= 0
                  ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                  : "cursor-pointer bg-primary hover:bg-primary/80"
              }`}
            >
              <img src="/buy2.png" alt="" className={perUnitWithMargin <= 0 ? "opacity-30" : ""} />
              <button className="text-sm" disabled={perUnitWithMargin <= 0}>BUY 1 SAMPLE</button>
            </div>
          </div>

          {/* Product Details */}

          <div className="pb-4 mt-2 mb-4">
            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Selected Color:</span>{" "}
                {selectedColor ? selectedColor : "No color selected"}
              </p>
            </div>
            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Artwork:</span>{" "}
                {selectedAdminCustomization
                  ? `${selectedAdminCustomization.method.applicationMethod} — ${selectedAdminCustomization.method.applicationType}${selectedPosition ? ` (${selectedPosition.positionName})` : ""}`
                  : getCleanArtworkName(selectedPrintMethod) || "Not selected"}
              </p>
            </div>
            {selectedAdminCustomization && customizationFile && (
              <div className="flex items-start gap-2 pt-3">
                <p className="text-white bg-primary p-1 rounded-[50%] text-xs">
                  <FaCheck />
                </p>
                <div className="text-sm">
                  <span className="font-bold">Uploaded File:</span>{" "}
                  <span className="text-gray-600">{customizationFile.name}</span>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Selected Size:</span> &nbsp;
                {selectedSize || "Not selected"}
              </p>
            </div>

            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Quantity:</span> {currentQuantity}
              </p>
            </div>

            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Setup Charge:</span>{" "}
                {Number(setupFee || 0).toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })}
              </p>
            </div>
            <div className="flex items-start gap-2 pt-3 ">
              <p className="text-white bg-primary p-1 rounded-[50%] text-xs ">
                <FaCheck />
              </p>
              <p className="text-sm">
                <span className="font-bold">Freight Charge:</span>
                {freightFee > 0 ? `$${freightFee.toFixed(2)}` : " TBD"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

OrderSummary.propTypes = {
  rawPerUnit: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  discountedUnitPrice: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  discountPct: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  currentQuantity: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  currentPrice: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  setShowQuoteForm: PropTypes.func,
  productId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  product: PropTypes.object,
  priceGroups: PropTypes.arrayOf(PropTypes.object),
  perUnitWithMargin: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  selectedColor: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  selectedPrintMethod: PropTypes.object,
  logoColor: PropTypes.string,
  selectedSize: PropTypes.string,
  selectedFile: PropTypes.object,
  deliveryDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
  freightFee: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  userEmail: PropTypes.string,
  setupFee: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  selectedAdminCustomization: PropTypes.object,
  selectedPosition: PropTypes.object,
  customizationFile: PropTypes.object,
};

export default OrderSummary;
