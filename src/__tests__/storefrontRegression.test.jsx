// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Modal from "../components/Common/Modal";
import Specification from "../components/product/DescriptionTabs/Specification";
import ProductNotFound from "../components/product/ProductNotFound";
import ColorFilter from "../components/shared/ColorFilter";
import { ProductsContext } from "../context/ProductsContext";
import cart, { addToCart } from "../redux/slices/cartSlice";
import { imagePriority } from "../utils/imagePriority";

afterEach(cleanup);

it("registers Escape only while the same modal is open", () => {
  const close = vi.fn();
  const modal = (open) => <Modal isOpen={open} onClose={close}>Example</Modal>;
  const view = render(modal(false));
  const escape = () => fireEvent.keyDown(document, { key: "Escape" });
  escape();
  expect(close).not.toHaveBeenCalled();
  view.rerender(modal(true));
  escape();
  expect(close).toHaveBeenCalledTimes(1);
  view.rerender(modal(false));
  escape();
  expect(close).toHaveBeenCalledTimes(1);
});

it("switches specification tabs without revealing extra details", () => {
  const item = { product: { details: [
    { name: "Fabric", detail: "Cotton" },
    { name: "Additional Info", detail: "Extra" },
  ] } };
  const tab = (active) => <Specification activeTab={active} single_product={item} />;
  const view = render(tab("About"));
  expect(screen.queryByText("Cotton")).toBeNull();
  view.rerender(tab("Specification"));
  expect(screen.getByText("Cotton")).toBeTruthy();
  expect(screen.queryByText("Extra")).toBeNull();
  view.rerender(tab("About"));
  expect(screen.queryByText("Cotton")).toBeNull();
});

it.each([["Browse Products", "/shop"], ["Contact our support team", "/contact"]])(
  "retries a failed product lookup once and supports %s", (label, path) => {
    const retry = vi.fn();
    render(<MemoryRouter><Routes>
      <Route path="/" element={<ProductNotFound onRetry={retry} />} />
      <Route path={path} element={<p>Destination</p>} />
    </Routes></MemoryRouter>);
    fireEvent.click(screen.getByText("Try Again"));
    expect(retry).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(label));
    expect(screen.getByText("Destination")).toBeTruthy();
  },
);

it("uses catalogue colours and resets pagination when selecting a filter", () => {
  const setPaginationData = vi.fn();
  const getProducts = { attributes: [{ name: "Colour", values: ["Teal"] }] };
  render(<MemoryRouter initialEntries={["/shop?page=3"]}>
    <ProductsContext.Provider value={{ getProducts, setPaginationData }}>
      <ColorFilter toggleSidebar={vi.fn()} />
    </ProductsContext.Provider>
  </MemoryRouter>);
  fireEvent.click(screen.getByText("Teal"));
  const update = setPaginationData.mock.calls.at(-1)[0];
  expect(update({ page: 3, productTypeId: "PA" })).toMatchObject({
    page: 1, colors: ["Teal"], productTypeId: "PA",
  });
});

it("computes cart totals from quantity and unit price without mutating the payload", () => {
  const payload = { id: "sample", userEmail: "test@example.invalid", quantity: 3, price: 2, totalPrice: 999 };
  const state = cart(undefined, addToCart(payload));
  expect(state.items[0].totalPrice).toBe(6);
  expect(payload.totalPrice).toBe(999);
});

it("retains the browser image priority hint", () => {
  const { rerender } = render(<img alt="Sample" {...imagePriority(true)} />);
  expect(screen.getByRole("img").getAttribute("fetchpriority")).toBe("high");
  rerender(<img alt="Sample" {...imagePriority(false)} />);
  expect(screen.getByRole("img").getAttribute("fetchpriority")).toBe("auto");
});
