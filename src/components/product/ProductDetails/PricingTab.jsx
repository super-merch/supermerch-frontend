import PropTypes from "prop-types";
import { getCleanArtworkName, isNonArtworkAddition } from "@/utils/productUtils";
import { isProductCategory } from "@/utils/utils";
import { useCallback, useEffect, useMemo } from "react";

const NONE_ARTWORK_KEY = "__none_artwork__";

const PricingTab = ({
  selectedPrintMethod,
  artworkSource,
  adminCustomizations = [],
  selectedAdminCustomization,
  setSelectedAdminCustomization,
  selectedPosition,
  setSelectedPosition,
  selectedSize,
  currentQuantity,
  availablePriceGroups,
  parseSizing,
  setSelectedPrintMethod,
  setCurrentQuantity,
  setActiveIndex,
  setShowSizeGuide,
  getPriceForQuantity,
  pricingSummary,
  setSelectedSize,
  single_product,
  setShowQuoteForm,
  selectedLeadTimeAddition,
  setSelectedLeadTimeAddition,
  stockAvailability,
  setActiveInfoTab,
}) => {
  const getTrimmedDescription = (description) => {
    return description?.trim()?.split(" (")[0];
  };

  // Find all additions with the same promodata_decoration as the selected print method
  const getLeadTimeOptions = useCallback(
    (decoration) => {
      if (!decoration) return [];

      // Find all groups (base or addition) that match this decoration name
      const allOptions = availablePriceGroups.filter((group) => {
        const decoName = group.promodata_decoration || group.description;
        return decoName === decoration && group.lead_time;
      });

      // Deduplicate by lead_time string to avoid redundant buttons
      const uniqueOptionsMap = new Map();
      allOptions.forEach((option) => {
        const leadTime = option.lead_time;
        if (!uniqueOptionsMap.has(leadTime)) {
          uniqueOptionsMap.set(leadTime, option);
        }
      });

      return Array.from(uniqueOptionsMap.values()).sort((a, b) => {
        // Optional: Sort lead times (e.g., 3 week before 8 week)
        const getWeeks = (s) => parseInt(s) || 0;
        return getWeeks(a.lead_time) - getWeeks(b.lead_time);
      });
    },
    [availablePriceGroups]
  );

  const leadTimeOptions = useMemo(() => {
    if (!selectedPrintMethod) return [];
    return getLeadTimeOptions(selectedPrintMethod.promodata_decoration);
  }, [selectedPrintMethod, getLeadTimeOptions]);

  // When print method changes, reset lead time selection
  useEffect(() => {
    if (
      selectedPrintMethod?.type === "addition" &&
      leadTimeOptions.length > 0
    ) {
      // Auto-select first lead time option if none selected or if decoration doesn't match
      if (
        !selectedLeadTimeAddition ||
        selectedLeadTimeAddition.promodata_decoration !==
          selectedPrintMethod.promodata_decoration ||
        !leadTimeOptions.some(
          (opt) =>
            opt.key === selectedLeadTimeAddition.key &&
            opt.lead_time === selectedLeadTimeAddition.lead_time,
        )
      ) {
        const firstOption = leadTimeOptions[0];
        if (firstOption) {
          setSelectedLeadTimeAddition(firstOption);
          // Update selectedPrintMethod to use first option's price_breaks
          setSelectedPrintMethod({
            ...selectedPrintMethod,
            price_breaks: firstOption.price_breaks,
            setup: firstOption.setup,
            lead_time: firstOption.lead_time,
          });
        }
      }
    } else {
      // Clear lead time selection if not an addition or no options available
      setSelectedLeadTimeAddition(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedPrintMethod?.key,
    selectedPrintMethod?.promodata_decoration,
    leadTimeOptions.length,
  ]);

  // Get the effective print method (use selectedLeadTimeAddition if available)
  const effectivePrintMethod = selectedLeadTimeAddition || selectedPrintMethod;

  const isClothing = isProductCategory(single_product, "Clothing");
  const lowMoqIsLowStock = Boolean(stockAvailability?.isLowMoqLowStock);
  const isSupermerchArtwork = artworkSource === "supermerch" && adminCustomizations.length > 0;

  const artworkOptions = useMemo(() => {
    if (isSupermerchArtwork) {
      return adminCustomizations.map((cust) => ({
        key: cust._id,
        description: [cust.method?.applicationMethod, cust.method?.applicationType]
          .filter(Boolean)
          .join(" - "),
        customization: cust,
      }));
    }

    const options = [];

    const seenDecorations = new Set();
    availablePriceGroups.forEach((group) => {
      if (isNonArtworkAddition(group)) return;

      // Priority for decoration name: promodata_decoration field, then cleaned description
      const decoName = group.promodata_decoration || group.description;

      if (!decoName || seenDecorations.has(decoName)) return;
      seenDecorations.add(decoName);
      options.push(group);
    });

    return options;
  }, [availablePriceGroups, adminCustomizations, isSupermerchArtwork]);

  const selectedArtworkValue = useMemo(() => {
    if (isSupermerchArtwork) {
      return selectedAdminCustomization?._id || artworkOptions[0]?.key || NONE_ARTWORK_KEY;
    }

    if (!selectedPrintMethod) return artworkOptions[0]?.key || "";

    const exactMatch = artworkOptions.find(
      (option) => option.key === selectedPrintMethod.key,
    );
    if (exactMatch) return exactMatch.key;

    const decoMatch = artworkOptions.find(
      (option) =>
        option.promodata_decoration === selectedPrintMethod.promodata_decoration,
    );
    if (decoMatch) return decoMatch.key;

    return artworkOptions[0]?.key || "";
  }, [artworkOptions, isSupermerchArtwork, selectedAdminCustomization, selectedPrintMethod]);

  const handleArtworkChange = (event) => {
    const selectedKey = event.target.value;

    const selectedOption = artworkOptions.find((option) => option.key === selectedKey);
    if (!selectedOption) return;

    if (isSupermerchArtwork) {
      const customization = selectedOption.customization;
      setSelectedAdminCustomization?.(customization || null);
      // Don't auto-select position, let user choose in Decoration tab
      setSelectedPosition?.(null);
      return;
    }

    setSelectedLeadTimeAddition(null);
    setSelectedPrintMethod(selectedOption);

    const sortedBreaks = [...(selectedOption.price_breaks || [])].sort(
      (a, b) => a.qty - b.qty,
    );
    if (sortedBreaks.length > 0) {
      setCurrentQuantity(sortedBreaks[0].qty);
      setActiveIndex(0);
    }
  };

  return (
    <div className="overflow-x-auto space-y-1 !text-black">
      <div className="flex md:flex-row flex-col justify-between items-start gap-2 w-full">
        <div className="flex flex-col">
          <div className="flex justify-start items-center gap-4">
            <label htmlFor="artwork-method" className="font-medium my-2">
              Artwork:
            </label>
            <select
              id="artwork-method"
              value={selectedArtworkValue}
              onChange={handleArtworkChange}
              className="px-2 py-2 border rounded-md outline-none min-w-[230px]"
            >
              {artworkOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {isSupermerchArtwork
                    ? getTrimmedDescription(option.description) ||
                      option.customization?.method?.applicationMethod ||
                      "Artwork"
                    : getCleanArtworkName(option)}
                </option>
              ))}
            </select>
          </div>
          {isSupermerchArtwork && selectedAdminCustomization && !selectedPosition && (
            <p className="text-sm text-primary font-medium mt-1">
              Please go to the{" "}
              <span
                className="font-bold underline cursor-pointer hover:text-amber-700"
                onClick={() => setActiveInfoTab("decoration")}
              >
                Decoration tab
              </span>{" "}
              to choose a position.
            </p>
          )}
        </div>

        {isClothing && parseSizing()?.sizes?.length > 1 && (
          <div className="flex flex-col">
            <div className="flex justify-start items-center gap-4">
              <label htmlFor="print-method" className="w- my-2  font-medium">
                Size:
              </label>
              <select
                id="print-method"
                value={selectedSize}
                onChange={(e) => {
                  setSelectedSize(e.target.value);
                }}
                className="w-fll px-2 py-2 border rounded-md outline-none"
              >
                {parseSizing().sizes?.map((size, index) => (
                  <option key={index} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
            <p
              className="w-full text-right hover:underline text-sm text-black cursor-pointer"
              onClick={() => setShowSizeGuide(true)}
            >
              * See Size Guide
            </p>
          </div>
        )}
      </div>
      {/* Lead Time Selection for Additions */}
      {leadTimeOptions.length > 0 && (
        <div className="flex justify-start items-start gap-2 mt-3">
          <label className="w-max min-w-[100px] font-medium text-black">
            Lead Time:
          </label>
          <div className="flex flex-wrap gap-2">
            {leadTimeOptions.map((option, index) => {
              const isSelected =
                selectedLeadTimeAddition?.key === option.key &&
                selectedLeadTimeAddition?.lead_time === option.lead_time;
              return (
                <button
                  key={`${option.lead_time}-${option.key}-${index}`}
                  onClick={() => {
                    setSelectedLeadTimeAddition(option);
                    // Update selectedPrintMethod to use this addition's price_breaks
                    setSelectedPrintMethod({
                      ...selectedPrintMethod,
                      price_breaks: option.price_breaks,
                      setup: option.setup,
                      lead_time: option.lead_time,
                    });
                    // Reset to first price break
                    if (option.price_breaks?.length > 0) {
                      setCurrentQuantity(option.price_breaks[0].qty);
                    }
                  }}
                  className={`px-2 py-1.5 rounded-md border text-sm font-medium transition-all ${
                    isSelected
                      ? "bg-primary/10 text-primary border-primary"
                      : "bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200"
                  }`}
                >
                  {option.lead_time}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!isClothing && (
        <span className="text-sm text-black mt-3">
          * The pricing includes 1 col - 1 position
        </span>
      )}

          {Number(pricingSummary?.discountPercent || 0) > 0 && (
            <div className="mt-2 p-2 rounded-md border border-emerald-200 bg-emerald-50 text-sm text-emerald-900">
              Product discount applied:{" "}
              <span className="font-semibold">
                {pricingSummary.discountMode === "FLAT"
                  ? `A$${Number(pricingSummary.discountAmount || 0).toFixed(2)} OFF`
                  : `${Number(pricingSummary.discountAmount || pricingSummary.discountPercent || 0)}% OFF`}
              </span>
            </div>
          )}

      {(() => {
        // Sort price breaks once for reuse - use effectivePrintMethod
        const sortedBreaks = effectivePrintMethod?.price_breaks
          ? [...effectivePrintMethod.price_breaks].sort((a, b) => a.qty - b.qty)
          : [];
        const firstQuantity = sortedBreaks[0]?.qty;
        const showContactRow = sortedBreaks.length > 0 && firstQuantity > 2;

        return (
          <table className="min-w-full text-xs sm:text-sm">
            <thead>
              <tr className="text-left text-black">
                <th className="py-1.5 pr-4 text-base sm:text-xl w-1/4">Select</th>
                <th className="py-1.5 pr-4 text-base sm:text-xl w-1/4">Qty</th>
                <th className="py-1.5 pr-4 text-base sm:text-xl w-1/4">
                  Unit <span className="text-gray-500 text-xs">(ex GST)</span>
                </th>
                <th className="py-1.5 pr-4 text-base sm:text-xl w-1/4">Total</th>
              </tr>
            </thead>
            <tbody>
              {/* Contact row for quantities below first price break */}
              {showContactRow && (
                <tr className="border-t hover:bg-gray-50 text-black">
                  <td className="py-1.5 pr-4 align-middle text-md text-black">
                    <input
                      type="radio"
                      name="priceTier"
                      aria-label="Contact for quote"
                      disabled
                      className="opacity-50 cursor-not-allowed"
                    />
                  </td>
                  <td className="py-1.5 pr-4 align-middle text-lg text-black">
                    0-{firstQuantity - 1}
                  </td>
                  <td
                    className="py-1.5   text-lg text-black text-right"
                    colSpan={2}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowQuoteForm?.({ state: true, from: "lowMOQ" });
                        setCurrentQuantity(0);
                      }}
                      disabled={lowMoqIsLowStock}
                      className={`px-3 py-1.5 text-white text-xs sm:text-sm font-medium rounded-md transition-colors ${
                        lowMoqIsLowStock
                          ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                          : "bg-primary hover:bg-primary/90"
                      }`}
                    >
                      {lowMoqIsLowStock ? "Low Stock" : "For Low MOQ, Contact Us"}
                    </button>
                  </td>
                </tr>
              )}
              {sortedBreaks.map((item, i) => {
                const baseProductPrice = getPriceForQuantity(item.qty);
                let methodUnit =
                  effectivePrintMethod?.type === "base"
                    ? item.price
                    : baseProductPrice + item.price;
                let methodOriginal =
                  effectivePrintMethod.type === "base"
                    ? Number(item.originalPrice)
                    : null;

                if (effectivePrintMethod?.type !== "base") {
                  const baseGroup = availablePriceGroups.find((group) => group.type === "base");
                  const baseBreaks = [...(baseGroup?.price_breaks || [])].sort((a, b) => a.qty - b.qty);
                  let selectedBaseBreak = baseBreaks[0] || null;

                  for (let k = 0; k < baseBreaks.length; k += 1) {
                    if (item.qty >= baseBreaks[k].qty) {
                      selectedBaseBreak = baseBreaks[k];
                    } else {
                      break;
                    }
                  }

                  const baseOriginal = Number(selectedBaseBreak?.originalPrice);
                  const additionOriginal = Number(item.originalPrice);
                  if (Number.isFinite(baseOriginal) && Number.isFinite(additionOriginal)) {
                    methodOriginal = baseOriginal + additionOriginal;
                  }
                }

                const unitFinal = methodUnit;
                const total = unitFinal * item.qty;
                const originalTotal = Number.isFinite(methodOriginal)
                  ? methodOriginal * item.qty
                  : null;

                // Check if this price tier applies to the current quantity
                const isSelected =
                  currentQuantity >= item.qty &&
                  (i === (sortedBreaks?.length || 0) - 1 ||
                    currentQuantity < sortedBreaks[i + 1].qty);

                if (!effectivePrintMethod) return null;
                return (
                  <tr
                    key={item.qty}
                    className={`border-t cursor-pointer hover:bg-blue-50/80 text-black ${
                      isSelected ? "bg-blue-50/80" : "hover:bg-gray-50"
                    }`}
                    onClick={() => {
                      setCurrentQuantity(item.qty);
                      setActiveIndex(i);
                    }}
                  >
                    <td className="py-1.5 pr-4 align-middle text-base sm:text-lg text-black">
                      <input
                        type="radio"
                        name="priceTier"
                        aria-label={`Select ${item.qty}+ tier`}
                        checked={isSelected}
                        onChange={() => {
                          setCurrentQuantity(item.qty);
                          setActiveIndex(i);
                        }}
                      />
                    </td>
                    <td className="py-1.5 pr-4 align-middle text-base sm:text-lg text-black">
                      {item.qty}+
                    </td>
                    <td className="py-1.5 pr-4 align-middle text-base sm:text-lg text-black">
                      <div className="flex flex-col">
                        {Number(pricingSummary?.discountPercent || 0) > 0 && Number.isFinite(methodOriginal) && methodOriginal > unitFinal && (
                          <span className="text-xs text-red-500 line-through">
                            ${methodOriginal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        )}
                        <span>
                          ${unitFinal.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="py-1.5 align-middle text-base sm:text-lg text-black">
                      <div className="flex flex-col">
                        {Number(pricingSummary?.discountPercent || 0) > 0 && Number.isFinite(originalTotal) && originalTotal > total && (
                          <span className="text-xs text-red-500 line-through">
                            ${originalTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        )}
                        <span>
                          ${total.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      })()}
    </div>
  );
};

PricingTab.propTypes = {
  selectedPrintMethod: PropTypes.object,
  artworkSource: PropTypes.string,
  adminCustomizations: PropTypes.arrayOf(PropTypes.object),
  selectedAdminCustomization: PropTypes.object,
  setSelectedAdminCustomization: PropTypes.func,
  selectedPosition: PropTypes.object,
  setSelectedPosition: PropTypes.func,
  selectedSize: PropTypes.string,
  currentQuantity: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  availablePriceGroups: PropTypes.arrayOf(PropTypes.object),
  parseSizing: PropTypes.func,
  setSelectedPrintMethod: PropTypes.func,
  setCurrentQuantity: PropTypes.func,
  setActiveIndex: PropTypes.func,
  setShowSizeGuide: PropTypes.func,
  getPriceForQuantity: PropTypes.func,
  pricingSummary: PropTypes.object,
  setSelectedSize: PropTypes.func,
  single_product: PropTypes.object,
  setShowQuoteForm: PropTypes.func,
  selectedLeadTimeAddition: PropTypes.object,
  setSelectedLeadTimeAddition: PropTypes.func,
  stockAvailability: PropTypes.object,
  setActiveInfoTab: PropTypes.func,
};

export default PricingTab;
