// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import NavigationMenu from "@/components/Common/NavigationMenu";

afterEach(cleanup);
for (const variant of ["horizontal", "vertical"]) {
  it(`exposes native category controls in the ${variant} menu`, () => {
    const choose = vi.fn();
    const items = [
      { id: "collections", name: "Collections", hasSubmenu: true, submenu: [
        { id: "new", name: "New arrivals", onClick: choose },
      ] },
      { id: "australia", name: "Australia Made", path: "/australia-made" },
    ];
    render(<MemoryRouter><NavigationMenu variant={variant} menuItems={items} /></MemoryRouter>);
    const trigger = screen.getByRole("button", { name: "Collections" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const entry = screen.getByRole("button", { name: "New arrivals" });
    if (variant === "horizontal") {
      entry.focus();
      fireEvent.keyDown(entry, { key: "Escape" });
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByRole("link", { name: "Australia Made" })).toHaveAttribute("href", "/australia-made");
      fireEvent.click(trigger);
    } else {
      expect(screen.getByRole("button", { name: "Australia Made" })).toBeEnabled();
    }
    fireEvent.click(screen.getByRole("button", { name: "New arrivals" }));
    expect(choose).toHaveBeenCalledTimes(1);
  });
}
