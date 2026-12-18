import { useState, useEffect } from "react";
import { RiArrowDropDownLine } from "react-icons/ri";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";

const COLUMN_COLOR_MAP = {
  primary: "#13a89e",
  teal: "#0d9488",
  blue: "#2563eb",
  green: "#16a34a",
  orange: "#ea580c",
  purple: "#7c3aed",
  pink: "#db2777",
  red: "#dc2626",
  gray: "#4b5563",
};

const resolveColumnColor = (colorKey) =>
  COLUMN_COLOR_MAP[String(colorKey || "").toLowerCase()] || COLUMN_COLOR_MAP.primary;

const NavigationMenu = ({
  menuItems = [],
  onItemClick,
  onSubItemClick,
  className = "",
  size = "default", // "small", "default", "large"
  variant = "horizontal", // "horizontal", "vertical"
}) => {
  const [activeItem, setActiveItem] = useState(null);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [clickedItem, setClickedItem] = useState(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [expandedSubItem, setExpandedSubItem] = useState(null);
  const [searchParams] = useSearchParams();

  const sizeClasses = {
    small: {
      item: "text-base px-2 py-1",
      submenu: "text-sm px-2 py-1",
      megaMenu: "w-80",
      noMegaMenu: "w-80",
    },
    default: {
      item: "text-sm px-3 py-2",
      submenu: "text-base px-3 py-1",
      megaMenu: "w-[1100px]",
      noMegaMenu: "w-64",
    },
    large: {
      item: "text-lg px-4 py-3",
      submenu: "text-lg px-4 py-2",
      megaMenu: "w-[1200px]",
      noMegaMenu: "w-[800px]",
    },
  };

  const currentSize = sizeClasses[size] || sizeClasses.default;

  // Detect if device is desktop (≥ 1024px)
  useEffect(() => {
    const checkIsDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };

    checkIsDesktop();
    window.addEventListener("resize", checkIsDesktop);
    return () => window.removeEventListener("resize", checkIsDesktop);
  }, []);

  const handleItemClick = (item) => {
    // Always navigate to the main page when clicking the main item
    if (item.onClick) {
      item.onClick();
    } else if (onItemClick) {
      onItemClick(item);
    }
    setHoveredItem(null);
    setActiveItem(null);
  };

  const toggleMenu = (item, visible) => {
    const next = visible ? null : item.id;
    if (isDesktop) setHoveredItem(next);
    else setClickedItem(next);
    setActiveItem(next ? item.submenu?.[0]?.id ?? next : null);
  };

  const handleMouseEnter = (item) => {
    // Only handle hover on desktop
    if (isDesktop && item.hasSubmenu) {
      setHoveredItem(item.id);
      setActiveItem(item.id);
    }
  };

  const handleMouseLeave = () => {
    // Only handle mouse leave on desktop
    if (isDesktop) {
      setHoveredItem(null);
    }
  };

  const renderSubmenu = (item) => {
    if (!item.hasSubmenu || !item.submenu) return null;

    // Determine if submenu should be visible
    const isVisible = isDesktop
      ? hoveredItem === item.id
      : clickedItem === item.id;

    // On mobile, don't render submenu at all if not visible
    if (!isDesktop && !isVisible) return null;

    const hasNestedSubcategories = item.submenu.some((subItem) => {
      const hasColumnItems = Array.isArray(subItem.columns)
        ? subItem.columns.some((column) => Array.isArray(column.items) && column.items.length > 0)
        : false;
      const hasSubItems = Array.isArray(subItem.subItems) && subItem.subItems.length > 0;
      return hasColumnItems || hasSubItems;
    });

    return (
      <div
        className={`absolute top-full z-50 transition-all duration-300 ${item.megaMenu ? "inset-x-0" : "left-0"
          } ${isVisible
            ? "opacity-100 visible translate-y-0"
            : "opacity-0 invisible -translate-y-2"
          }`}
      >
        <div className="mx-auto pt-4">
          <div
            className={cn(
              "overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl transition-all duration-300",
              item.megaMenu && "mx-auto max-w-full",
              item.megaMenu
                ? (item.submenu?.length === 1 || item.name === "Collections" ? "w-[1100px]" : currentSize.megaMenu)
                : currentSize.noMegaMenu
            )}
          >
            {item.megaMenu ? (
              !hasNestedSubcategories ? (
                <div className="p-6 bg-white">
                  <div className={cn(
                    item.name === "Collections" 
                      ? "grid grid-cols-6 gap-x-6 gap-y-2" 
                      : "flex flex-wrap gap-x-10 gap-y-4"
                  )}>
                    {item.submenu.map((subItem) => (
                      <button
                        key={subItem.id}
                        onClick={() => handleItemClick(subItem)}
                        className="text-sm text-gray-700 hover:text-primary font-medium text-start px-3 py-2 rounded-md hover:bg-blue-50 transition-all duration-200 min-w-[150px] w-auto"
                      >
                        <span className="leading-relaxed">{subItem.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-[200px_1fr]">
                  {/* Sidebar Navigation */}
                  <div className="border-r border-gray-200 bg-gradient-to-b from-gray-50 to-white">
                    <nav className="flex flex-col p-3 space-y-1">
                      {item.submenu.map((subItem) => (
                        <button
                          key={subItem.id}
                          className={cn(
                            "flex items-center justify-between gap-3 px-2 py-2 text-sm font-semibold transition-all duration-200 text-left rounded-lg group",
                            activeItem === subItem.id
                              ? "bg-primary text-white shadow-md scale-[1.02]"
                              : "text-gray-700 hover:bg-blue-50 hover:text-primary"
                          )}
                          onMouseEnter={() => setActiveItem(subItem.id)}
                          onClick={() => handleItemClick(subItem)}
                        >
                          <span className="flex-1 text-left">{subItem.name}</span>
                          <ChevronRight
                            className={cn(
                              "w-4 h-4 transition-all flex-shrink-0",
                              activeItem === subItem.id
                                ? "translate-x-1 text-white"
                                : "text-gray-400 group-hover:text-primary group-hover:translate-x-0.5"
                            )}
                          />
                        </button>
                      ))}
                    </nav>
                  </div>

                  {/* Content Area */}
                  <div className="w-full p-4 bg-white min-h-[250px] max-h-[70vh] overflow-y-auto">
                    {(() => {
                      const activeSubItem = item.submenu.find(
                        (subItem) => subItem.id === activeItem
                      );

                      if (!activeSubItem)
                        return (
                          <div className="flex items-center justify-center h-full text-gray-400">
                            <p className="text-sm">
                              Hover over a category to see items
                            </p>
                          </div>
                        );

                      // Check if this is a promotional item with columns
                      if (activeSubItem.columns) {
                        return (
                          <div>
                            {/* Columns Grid */}
                            <div
                              className="flex flex-nowrap gap-x-8 gap-y-6"
                            >
                              {activeSubItem.columns.map((column, colIndex) => (
                                <div key={colIndex} className="space-y-2">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div
                                      className="w-1 h-4 rounded-full"
                                      style={{ backgroundColor: resolveColumnColor(column.color) }}
                                    ></div>
                                    <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                                      {column.title}
                                    </h4>
                                  </div>
                                  <div className="space-y-0">
                                    {column.items.map((itemName, itemIndex) => {
                                      const subSubItem =
                                        activeSubItem.subItems.find(
                                          (si) =>
                                            si.name === itemName &&
                                            si.columnTitle === column.title
                                        );

                                      return (
                                        <button
                                          key={itemIndex}
                                          onClick={() =>
                                            subSubItem &&
                                            handleItemClick(subSubItem)
                                          }
                                          className="text-xs text-gray-700 hover:text-primary font-medium text-start px-2 py-1 rounded-md hover:bg-blue-50 transition-all duration-200 w-full group flex items-center justify-between"
                                        >
                                          <span className="leading-relaxed">
                                            {itemName}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      // Default grid for non-promotional items
                      return (
                        <div>
                          <div className="flex flex-wrap gap-3">
                            {activeSubItem.subItems?.map((subSubItem, index) => (
                              <button
                                key={index}
                                onClick={() => handleItemClick(subSubItem)}
                                className="text-xs text-gray-700 hover:text-primary font-medium text-start px-2 py-1 rounded-md hover:bg-blue-50 transition-all duration-200 border border-transparent hover:border-blue-200 group flex items-center justify-between"
                              >
                                <span className="leading-relaxed">
                                  {subSubItem.name}
                                </span>
                                <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all flex-shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )
            ) : (
              // Regular submenu layout
              <div className="p-2 bg-white">
                <div className="flex flex-col gap-0.5">
                  {item.submenu.map((subItem, index) => (
                    <button
                      key={index}
                      onClick={() => handleItemClick(subItem)}
                      className="text-sm text-gray-700 hover:text-primary font-medium text-start px-3 py-2 rounded-lg hover:bg-blue-50 transition-all duration-200 group flex items-center justify-between"
                    >
                      <span className="leading-relaxed">{subItem.name}</span>
                      <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (variant === "vertical") {
    return (
      <nav className={`space-y-2 scrollbar-hide ${className}`}>
        {menuItems.map((item) => {
          const isSubmenuVisible = clickedItem === item.id;

          return (
            <div key={item.id} className="space-y-1">
              <button type="button"
                aria-expanded={item.hasSubmenu ? isSubmenuVisible : undefined}
                className={cn(
                  "flex w-[calc(100%-1rem)] items-center justify-between cursor-pointer rounded-xl p-4 transition-all duration-300 group mx-2",
                  isSubmenuVisible
                    ? "bg-primary text-white shadow-lg translate-x-1"
                    : "hover:bg-gray-50 text-gray-800 hover:translate-x-1",
                  currentSize.item
                )}
                onClick={() => {
                  if (item.hasSubmenu) {
                    setClickedItem(isSubmenuVisible ? null : item.id);
                  } else {
                    handleItemClick(item);
                    onSubItemClick && onSubItemClick();
                  }
                }}
              >
                <span className="capitalize font-bold text-lg tracking-tight group-hover:opacity-90 transition-opacity">
                  {item.name}
                </span>
                {item.hasSubmenu && (
                  <RiArrowDropDownLine
                    className={cn(
                      "text-3xl transition-transform duration-500",
                      isSubmenuVisible
                        ? "rotate-180 text-white"
                        : "rotate-0 text-gray-400 group-hover:text-primary"
                    )}
                  />
                )}
              </button>

              {item.hasSubmenu && item.submenu && isSubmenuVisible && (
                <div className="mx-4 mt-2 space-y-1 border-l-2 border-primary/20 pl-4 py-2 animate-in fade-in slide-in-from-left-2 duration-300">
                  {item.submenu.map((subItem) => (
                    <div key={subItem.id} className="space-y-1">
                      <button type="button"
                        style={{ width: "100%" }}
                        className={cn(
                          "flex items-center justify-between cursor-pointer rounded-lg p-3 transition-all duration-200 group",
                          expandedSubItem === subItem.id
                            ? "bg-gray-50 text-primary font-bold"
                            : "hover:bg-gray-50 text-gray-600",
                          currentSize.submenu
                        )}
                        onClick={() => {
                          if (subItem.subItems && subItem.subItems.length > 0) {
                            setExpandedSubItem(expandedSubItem === subItem.id ? null : subItem.id);
                          } else {
                            handleItemClick(subItem);
                            onSubItemClick && onSubItemClick();
                          }
                        }}
                      >
                        <span className="font-semibold tracking-tight transition-colors">
                          {subItem.name}
                        </span>

                        {subItem.subItems && subItem.subItems.length > 0 && (
                          <ChevronRight
                            className={cn(
                              "w-4 h-4 transition-transform duration-300",
                              expandedSubItem === subItem.id
                                ? "rotate-90 text-primary"
                                : "text-gray-400 group-hover:text-primary"
                            )}
                          />
                        )}
                      </button>

                      {subItem.subItems &&
                        subItem.subItems.length > 0 &&
                        expandedSubItem === subItem.id && (
                          <div className="ml-3 mt-1 space-y-1 border-l border-gray-100 pl-4 animate-in fade-in slide-in-from-top-1 duration-200">
                            {subItem.subItems.map((subSubItem, idx) => (
                              <button type="button"
                                style={{ width: "100%" }}
                                key={idx}
                                className={cn(
                                  "cursor-pointer rounded-lg p-3 transition-all duration-200 group hover:bg-gray-50",
                                  currentSize.submenu
                                )}
                                onClick={() => {
                                  handleItemClick(subSubItem);
                                  onSubItemClick && onSubItemClick();
                                }}
                              >
                                <span className="text-gray-500 font-medium text-sm group-hover:text-primary transition-colors">
                                  {subSubItem.name}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <nav>
      <ul className={`relative space-y-3 lg:space-y-0 lg:flex lg:items-center lg:gap-1 ${className}`}>
        {menuItems.map((item) => {
          const isSubmenuVisible = isDesktop
            ? hoveredItem === item.id
            : clickedItem === item.id;

          return (
            <li
              key={item.id}
              onMouseLeave={(event) => {
                if (!event.currentTarget.contains(document.activeElement)) handleMouseLeave();
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) handleMouseLeave();
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && isSubmenuVisible) {
                  event.preventDefault();
                  toggleMenu(item, true);
                  event.currentTarget.querySelector("button[aria-expanded]")?.focus();
                }
              }}
              className={`cursor-pointer ${item.hasSubmenu ? (item.megaMenu ? "group" : "group relative") : ""
                }`}
            >
              <div>
                <span
                  className={cn(
                    "flex capitalize items-center gap-1 transition-all duration-200 rounded-lg px-3 py-2 text-base font-semibold",
                    item.hasSubmenu
                      ? "text-gray-700 hover:text-primary hover:bg-blue-50"
                      : "text-gray-700 hover:text-primary hover:bg-gray-100",
                    isSubmenuVisible && "text-primary bg-blue-50"
                  )}
                  onMouseEnter={() => {
                    handleMouseEnter(item);
                    if (
                      item.name === "Promotional" ||
                      item.name === "Clothing" ||
                      item.name === "Hampers" ||
                      item.name === "Collections"
                    ) {
                      if (item.submenu?.length > 0) {
                        setActiveItem(item.submenu[0].id);
                      }
                    }
                  }}
                >
                  {(!item.hasSubmenu || item.name === "Rush Order") && (
                    <Link to={item.path} className="relative" onClick={handleMouseLeave}>
                      {item.name}
                    </Link>
                  )}
                  {item.hasSubmenu && (
                    <button
                      type="button"
                      aria-label={item.name}
                      aria-expanded={isSubmenuVisible}
                      className="relative flex items-center gap-1"
                      onClick={(event) => toggleMenu(item, event.detail === 0 && isSubmenuVisible)}
                    >
                      {item.name !== "Rush Order" && item.name}
                      {searchParams.get("type") === item.name && !isSubmenuVisible && (
                        <span className="absolute -bottom-2 left-0 right-0 h-0.5 bg-primary rounded-full" />
                      )}
                      <RiArrowDropDownLine aria-hidden="true" className={cn(
                        "text-xl transition-transform duration-300",
                        isSubmenuVisible && "rotate-180"
                      )} />
                    </button>
                  )}
                </span>
                {renderSubmenu(item)}
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

NavigationMenu.propTypes = {
  menuItems: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      path: PropTypes.string,
      hasSubmenu: PropTypes.bool,
      submenu: PropTypes.array,
      megaMenu: PropTypes.bool,
      onClick: PropTypes.func,
    })
  ).isRequired,
  onItemClick: PropTypes.func,
  onSubItemClick: PropTypes.func,
  className: PropTypes.string,
  size: PropTypes.oneOf(["small", "default", "large"]),
  variant: PropTypes.oneOf(["horizontal", "vertical"]),
};

export default NavigationMenu;
