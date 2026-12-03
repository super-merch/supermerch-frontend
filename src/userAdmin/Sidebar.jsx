import { AppContext } from "../context/AppContext";
import { AuthContext } from "../context/AuthContext";
import React, { useContext, useEffect, useState, useRef, useCallback } from "react";
import {
  LuLayoutDashboard,
  LuShoppingCart,
  LuFileText,
  LuMapPin,
  LuCreditCard,
  LuMenu,
  LuX,
  LuHeadphones,
} from "react-icons/lu";
import { useLocation, useSearchParams, useNavigate } from "react-router-dom";
import DashBoard from "../userAdmin/DashBoard";
import UserProducts from "./UserProducts";
import Adress from "./Adress";
import { IoIosLogOut } from "react-icons/io";
import AccountDetail from "./AccountDetail";
import OrdersContent from "./OrderContents";
import UserQuotes from "./UserQuotes";
import SupportTickets from "./SupportTickets";
import SupportTicketDetail from "./SupportTicketDetail";
import LogoutModal from "@/components/Common/LogoutModal";

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: LuLayoutDashboard },
  { id: "orders", label: "Orders", icon: LuShoppingCart },
  { id: "quotes", label: "My Quotes", icon: LuFileText },
  { id: "ordersDetails", label: "OrdersDetails", icon: LuShoppingCart },
  { id: "support", label: "Support", icon: LuHeadphones },
  { id: "supportDetail", label: "Ticket Detail", icon: LuHeadphones },
  { id: "address", label: "Address", icon: LuMapPin },
  { id: "account", label: "Account details", icon: LuCreditCard },
];

// Viewport height unit for the account container. 100dvh tracks the visible
// area as mobile browser toolbars show/hide (100vh is the toolbar-collapsed
// height on iOS Safari, which pushes the bottom of the pane off-screen/under
// the bottom bar). Fall back to 100vh where dvh isn't supported.
const VIEWPORT_HEIGHT =
  typeof CSS !== "undefined" && CSS.supports?.("height", "100dvh")
    ? "100dvh"
    : "100vh";

export default function SidebarTabs() {
  // const [activeTab, setActiveTab] = useState('dashboard')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);
  const location = useLocation();

  const { activeTab, setActiveTab, setNewId } = useContext(AppContext);
  const { handleLogout } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // If the route changed away from /my-account, restore body state immediately
  // This handles the case where Logo <Link to="/"> changes URL but AnimatePresence
  // delays unmounting, leaving the fixed sidebar visible on screen.
  useEffect(() => {
    if (location.pathname !== "/my-account") {
      document.body.style.overflow = "";
      const footer = document.querySelector("footer");
      if (footer) footer.style.display = "";
    }
  }, [location.pathname]);

  // Sync activeTab with URL hash on mount and when hash changes
  useEffect(() => {
    const hash = window.location.hash.slice(1).split("?")[0]; // Remove # and any query
    const validTabs = [
      "dashboard",
      "orders",
      "quotes",
      "address",
      "account",
      "ordersDetails",
      "support",
      "supportDetail",
    ];

    if (hash && validTabs.includes(hash)) {
      setActiveTab(hash);
      if (hash === "ordersDetails") {
        const orderId = searchParams.get("orderId");
        if (orderId) setNewId(orderId);
      }
    } else if (!hash) {
      setActiveTab("dashboard");
      window.location.hash = "#dashboard";
    }
  }, [location.hash, setActiveTab, searchParams, setNewId]);

  useEffect(() => {
    if (showLogoutPopup) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
  }, [showLogoutPopup]);

  // ── Lock body scroll & hide footer while this page is mounted ──
  const containerRef = useRef(null);
  const [containerHeight, setContainerHeight] = useState(VIEWPORT_HEIGHT);

  const recalcHeight = useCallback(() => {
    if (containerRef.current) {
      const top = containerRef.current.getBoundingClientRect().top;
      // Below lg the fixed MobileBottomBar covers the bottom of the viewport;
      // the variable is unset (0px) when the bar isn't shown. See index.css.
      setContainerHeight(
        `calc(${VIEWPORT_HEIGHT} - ${Math.max(0, top)}px - var(--mobile-tabbar-offset, 0px))`,
      );
    }
  }, []);

  useEffect(() => {
    // Lock body scroll so only inner content scrolls
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Hide footer
    const footer = document.querySelector("footer");
    if (footer) footer.style.display = "none";

    // Calculate available height
    recalcHeight();
    window.addEventListener("resize", recalcHeight);

    return () => {
      document.body.style.overflow = prev;
      if (footer) footer.style.display = "";
      window.removeEventListener("resize", recalcHeight);
    };
  }, [recalcHeight]);

  useEffect(() => {
    // Recompute on tab/hash changes because dynamic header/banner heights can shift the account container.
    window.scrollTo({ top: 0, behavior: "auto" });
    recalcHeight();
    const raf = requestAnimationFrame(recalcHeight);
    const timer = setTimeout(recalcHeight, 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [activeTab, location.hash, recalcHeight]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const activeTabMeta =
    tabs.find((t) => t.id === activeTab) ||
    tabs.find((t) => t.id === "dashboard");
  const activeTitle = activeTabMeta?.label || "Dashboard";
  const showBackToOrders = activeTab === "ordersDetails";
  const showBackToSupport = activeTab === "supportDetail";

  // When navigating away, render nothing so the fixed sidebar disappears immediately
  if (location.pathname !== "/my-account") {
    return null;
  }

  return (
    <div ref={containerRef} className="bg-gray-50 overflow-hidden" style={{ height: containerHeight }}>
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 lg:hidden"
        />
      )}

      <div className="w-full h-full">
        <div className="flex h-full bg-white shadow-sm overflow-hidden">
          {/* Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 w-[280px] bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 lg:flex-shrink-0 ${
              isSidebarOpen ? "translate-x-0" : "-translate-x-full z-[100]"
            } z-[100]`}
            aria-label="Dashboard navigation"
          >
            <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200">
              <div className="flex flex-col">
                <span className="text-xs text-gray-500">My Account</span>
                <h2 className="text-lg font-semibold text-gray-900">
                  Dashboard
                </h2>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Close menu"
              >
                <LuX className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-2">
              {tabs
                .filter((t) => t.id !== "ordersDetails" && t.id !== "supportDetail")
                .map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        window.location.hash = `#${tab.id}`;
                        setIsSidebarOpen(false);
                      }}
                      className={`flex items-center w-full gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-gray-800 hover:bg-gray-100"
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span className="text-sm">{tab.label}</span>
                    </button>
                  );
                })}

              <div className="my-3 border-t border-gray-200" />

              <button
                onClick={() => setShowLogoutPopup(true)}
                className="flex items-center w-full gap-3 px-3 py-2.5 rounded-lg text-left text-gray-800 hover:bg-gray-100 transition-colors"
              >
                <IoIosLogOut className="w-5 h-5" />
                <span className="text-sm font-semibold">Log out</span>
              </button>
            </nav>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Top bar */}
            <div className="flex-shrink-0 bg-white/90 backdrop-blur border-b border-gray-200">
              <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-6">
                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleSidebar}
                    className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
                    aria-label="Open menu"
                  >
                    <LuMenu className="w-6 h-6" />
                  </button>

                  <div>
                    <p className="text-xs text-gray-500">Account</p>
                    <h1 className="text-lg font-bold text-gray-900">
                      {activeTitle}
                    </h1>
                  </div>
                </div>

                {showBackToOrders && (
                  <button
                    onClick={() => {
                      setActiveTab("orders");
                      const params = new URLSearchParams(location.search);
                      params.delete("orderId");
                      navigate(
                        {
                          pathname: location.pathname,
                          search: params.toString(),
                          hash: "#orders",
                        },
                        { replace: true },
                      );
                    }}
                    className="px-3 py-2 text-sm font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Back to Orders
                  </button>
                )}
                {showBackToSupport && (
                  <button
                    onClick={() => {
                      setActiveTab("support");
                      navigate(
                        { pathname: location.pathname, hash: "#support" },
                        { replace: true },
                      );
                    }}
                    className="px-3 py-2 text-sm font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                  >
                    Back to Support
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 py-1">
              {activeTab === "dashboard" && <DashBoard />}
              {activeTab === "orders" && <OrdersContent />}
              {activeTab === "quotes" && <UserQuotes />}
              {activeTab === "support" && <SupportTickets />}
              {activeTab === "supportDetail" && <SupportTicketDetail />}
              {activeTab === "address" && <Adress />}
              {activeTab === "account" && <AccountDetail />}
              {activeTab === "ordersDetails" && <UserProducts />}
            </div>
          </div>

          {/* Logout Confirmation Modal */}
          {showLogoutPopup && (
            <LogoutModal
              showLogoutPopup={showLogoutPopup}
              setShowLogoutPopup={setShowLogoutPopup}
              handleLogout={handleLogout}
            />
          )}
        </div>
      </div>
    </div>
  );
}
