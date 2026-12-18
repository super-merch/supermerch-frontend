import PropTypes from "prop-types";
import { isNonArtworkAddition } from "@/utils/productUtils";
import { FaClock, FaInfoCircle } from "react-icons/fa";

const LeadTimeTab = ({ availablePriceGroups = [], useGenericFallback = true }) => {
  // Fallback to default data if no leadTimeData provided
  const defaultLeadTimeData = [
    {
      process: "Assembly",
      leadTime: "The process with the longest lead time +1 day",
    },
    {
      process: "ColourFlex Transfer/Faux Embroidery - Headwear",
      leadTime: "3 Days",
    },
    {
      process: "ColourFlex Transfer/Faux Embroidery - Umbrellas",
      leadTime: "3 Days",
    },
    { process: "Debossing | Hot Stamping", leadTime: "3 Days" },
    { process: "Digital Label", leadTime: "3 Days" },
    { process: "Digital Packaging Print", leadTime: "3 Days" },
    { process: "Direct Digital - Notebooks", leadTime: "3 Days" },
    { process: "Direct Digital - Pens", leadTime: "3 Days" },
    { process: "Embroidery (up to 10k stitches)", leadTime: "3 Days" },
    { process: "Foil Printing", leadTime: "3 Days" },
    {
      process: "Kitting",
      leadTime: "The process with the longest lead time +2 days",
    },
    { process: "Laser Engraving - Drinkware", leadTime: "3 Days" },
    { process: "Laser Engraving - Pens", leadTime: "3 Days" },
    {
      process: "Multi-Process",
      leadTime: "The process with the longest lead time +1 day",
    },
    { process: "Pad Print - Multi Colour", leadTime: "3 Days" },
    { process: "Pad Print - Multi Colour - Pens", leadTime: "3 Days" },
    { process: "Pad Print - Pens", leadTime: "3 Days" },
    { process: "Resin Label", leadTime: "3 Days" },
    { process: "Rotary Digital", leadTime: "4 Days" },
    { process: "Screen Print - Bags/Textiles", leadTime: "3 Days" },
    { process: "Screen Print - Bottles", leadTime: "3 Days" },
    { process: "Screen Print - Flat Bed", leadTime: "3 Days" },
    { process: "Screen Print - Mugs/Cups", leadTime: "3 Days" },
    { process: "Screen Print - Notebooks", leadTime: "3 Days" },
    { process: "Screen Print - Pens", leadTime: "3 Days" },
    { process: "Screen Print - Umbrellas", leadTime: "3 Days" },
    { process: "Silicone Debossing", leadTime: "3 Days" },
    { process: "Silicone Digital Print", leadTime: "3 Days" },
    { process: "Sublimation - Flat", leadTime: "3 Days" },
    { process: "Sublimation - Mugs", leadTime: "3 Days" },
    { process: "Sublimation - Umbrellas", leadTime: "3 Days" },
    { process: "x Melbourne Production", leadTime: "6 Days" },
  ];

  const leadTimeData = availablePriceGroups
    .filter((group) => group.type === "base" || !isNonArtworkAddition(group))
    .map((group) => ({
      method: group.description || group.promodata_decoration || group.type || "Standard",
      leadTime: group.lead_time,
    }))
    .filter(
      (item, index, self) =>
        item.leadTime &&
        index === self.findIndex((other) => other.method === item.method && other.leadTime === item.leadTime)
    );

  const mappedFromApi =
    leadTimeData.length > 0
      ? leadTimeData.map((item) => ({
          process: item.method,
          leadTime: item.leadTime,
        }))
      : [];

  const displayData =
    mappedFromApi.length > 0
      ? mappedFromApi
      : useGenericFallback
        ? defaultLeadTimeData
        : [];

  const hasCustomData = leadTimeData.length > 0;

  if (!useGenericFallback && mappedFromApi.length === 0) {
    return (
      <div className="text-center py-10 px-4">
        <FaInfoCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No lead time data for this product
        </h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          Decoration lead times appear when price groups are available from the supplier. Contact us for a quote to confirm timing.
        </p>
      </div>
    );
  }

  return (
    <>
      {" "}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-2">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="bg-white rounded-lg shadow-xl w-full overflow-hidden">
            {/* Info Banner - Only show for custom data */}

            <div className="bg-blue-50 border-b border-blue-100 px-6 py-3">
              <div className="flex items-start gap-2">
                <FaInfoCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-sm text-primary">
                  Lead times are estimates based on selected decoration methods.
                  All deliveries include an automatic +1 day buffer for artwork approval.
                  Actual production time may vary depending on order complexity
                  and current workload.
                </p>
              </div>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[300px]">
              <div className="px-6 py-4">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr className="bg-gray-50">
                        <th className="text-left py-4 px-4 font-semibold text-gray-900 border-b-2 border-primary/20">
                          {hasCustomData ? "Decoration Method" : "Process"}
                        </th>
                        <th className="text-left py-4 px-4 font-semibold text-gray-900 border-b-2 border-primary/20">
                          Lead Time (working days)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {displayData.map((item, index) => (
                        <tr
                          key={index}
                          className={`${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50"
                          } hover:bg-blue-50 transition-colors`}
                        >
                          <td className="py-2 px-2 text-gray-700 border-b border-gray-100 font-medium">
                            {item.process}
                          </td>
                          <td className="py-2 px-2 border-b border-gray-100">
                            <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary font-semibold rounded-full text-sm">
                              <FaClock className="w-3 h-3" />
                              {item.leadTime}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

LeadTimeTab.propTypes = {
  availablePriceGroups: PropTypes.arrayOf(PropTypes.object),
  useGenericFallback: PropTypes.bool,
};

export default LeadTimeTab;
