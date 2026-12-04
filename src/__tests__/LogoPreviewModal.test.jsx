// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LogoPreviewModal from "@/components/product/LogoPreviewModal";

const renderIt = () =>
  render(
    <LogoPreviewModal
      open
      onOpenChange={() => {}}
      imageUrl="/shirt.png"
      productName="Classic Tee"
    />,
  );

// Picks a file in the hidden file input, like a customer choosing a logo.
const chooseFile = (file) => {
  fireEvent.change(screen.getByTestId("logo-file-input"), {
    target: { files: [file] },
  });
};

describe("LogoPreviewModal", () => {
  beforeEach(() => {
    // jsdom has no real object URLs, so we fake them.
    URL.createObjectURL = vi.fn(() => "blob:fake-logo");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the upload prompt when no logo has been chosen", () => {
    renderIt();

    expect(
      screen.getByRole("heading", { name: "Preview your logo on Classic Tee" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Upload your logo to see it here")).toBeInTheDocument();
    expect(screen.queryByAltText("Your logo preview")).not.toBeInTheDocument();
  });

  it("shows the logo on the product after uploading a PNG", () => {
    renderIt();
    chooseFile(new File(["logo"], "logo.png", { type: "image/png" }));

    expect(screen.getByAltText("Your logo preview")).toHaveAttribute("src", "blob:fake-logo");
    expect(screen.queryByText("Upload your logo to see it here")).not.toBeInTheDocument();
  });

  it("shows an error for a file that is not an image", () => {
    renderIt();
    chooseFile(new File(["hello"], "notes.txt", { type: "text/plain" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please choose a PNG, JPG, WEBP or SVG image.",
    );
    expect(screen.queryByAltText("Your logo preview")).not.toBeInTheDocument();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("changes the logo's width when the size slider moves", () => {
    renderIt();
    chooseFile(new File(["logo"], "logo.png", { type: "image/png" }));

    expect(screen.getByAltText("Your logo preview")).toHaveStyle({ width: "30%" });

    fireEvent.change(screen.getByLabelText("Logo size"), { target: { value: "60" } });

    expect(screen.getByAltText("Your logo preview")).toHaveStyle({ width: "60%" });
  });
});
