import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import PropTypes from "prop-types";

// File types we accept, and the biggest file we accept (5 MB).
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Starting position and size of the logo (all in percent of the preview box).
const START_X = 50;
const START_Y = 50;
const START_SIZE = 30;

// Keeps a number between a minimum and a maximum.
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * A popup where the customer can see their logo on the product image.
 * Nothing is uploaded or saved: the logo stays in the browser and is
 * only shown on screen.
 */
export default function LogoPreviewModal({ open, onOpenChange, imageUrl, productName }) {
  const [logoUrl, setLogoUrl] = useState(null);
  const [x, setX] = useState(START_X);
  const [y, setY] = useState(START_Y);
  const [size, setSize] = useState(START_SIZE);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  // The hidden file input (so our own button can open it) and the preview box
  // (so we can measure where the pointer is inside it).
  const fileInputRef = useRef(null);
  const boxRef = useRef(null);

  // CLEAN-UP: a logo link made with URL.createObjectURL keeps the file in
  // memory until we revoke it. This runs whenever logoUrl changes (a new logo
  // was chosen, or the logo was removed) and when this component is removed
  // from the page, and throws away the old link each time.
  useEffect(() => {
    return () => {
      if (logoUrl) URL.revokeObjectURL(logoUrl);
    };
  }, [logoUrl]);

  // UPLOAD: when the customer picks a file, check it is an allowed image and
  // not too big, then make a temporary local link to it so an <img> can show it.
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    // Clear the input so picking the same file again still triggers a change.
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a PNG, JPG, WEBP or SVG image.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("That file is over 5 MB. Please choose a smaller image.");
      return;
    }

    setError("");
    setLogoUrl(URL.createObjectURL(file));
  };

  // DRAG: pressing on the logo starts a drag. Pointer events work for both
  // mouse and touch. "Pointer capture" keeps sending us move events even if
  // the finger or mouse slips off the logo.
  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  // While dragging, work out where the pointer is as a percent of the box
  // (0 = left/top edge, 100 = right/bottom edge) and move the logo's centre there.
  const handlePointerMove = (event) => {
    if (!dragging) return;
    const box = boxRef.current.getBoundingClientRect();
    const newX = ((event.clientX - box.left) / box.width) * 100;
    const newY = ((event.clientY - box.top) / box.height) * 100;
    setX(clamp(newX, 0, 100));
    setY(clamp(newY, 0, 100));
  };

  // Letting go (or the browser cancelling the touch) ends the drag.
  const handlePointerUp = () => {
    setDragging(false);
  };

  // Put the logo back in the middle at its starting size.
  const handleReset = () => {
    setX(START_X);
    setY(START_Y);
    setSize(START_SIZE);
  };

  // Take the logo off the preview (the clean-up above revokes its link).
  const handleRemove = () => {
    setLogoUrl(null);
    setError("");
    handleReset();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Dark see-through background behind the popup */}
        <Dialog.Overlay className="fixed inset-0 z-[1000] bg-black/70" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-[1000] flex max-h-[95vh] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-xl bg-white p-4 shadow-lg sm:p-6">
          {/* Close (X) button in the top-right corner */}
          <Dialog.Close
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </Dialog.Close>

          <Dialog.Title className="pr-12 text-lg font-semibold text-smallHeader">
            Preview your logo on {productName || "this product"}
          </Dialog.Title>

          {/* PREVIEW BOX: the product image, with the logo placed on top */}
          <div
            ref={boxRef}
            className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-xl border border-gray-200 bg-white sm:max-w-[min(520px,55vh)]"
          >
            <img
              src={imageUrl}
              alt={productName || "Product"}
              className="h-full w-full object-contain"
              draggable={false}
            />

            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Your logo preview"
                draggable={false}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute select-none"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${size}%`,
                  // Shift the logo back by half its size so x/y is its centre.
                  transform: "translate(-50%, -50%)",
                  cursor: dragging ? "grabbing" : "grab",
                  // Stop the page scrolling when dragging with a finger.
                  touchAction: "none",
                }}
              />
            ) : (
              // Before a logo is uploaded, show a dashed prompt in the middle.
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                <div className="rounded-xl border-2 border-dashed border-primary bg-white/80 px-4 py-3 text-center text-sm font-medium text-smallHeader">
                  Upload your logo to see it here
                </div>
              </div>
            )}
          </div>

          {/* UPLOAD: our visible button opens the hidden file picker */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleFileChange}
            className="hidden"
            data-testid="logo-file-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current.click()}
            className="min-h-[44px] w-full rounded-xl bg-primary px-4 py-2 font-semibold text-white hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            {logoUrl ? "Change logo" : "Upload logo"}
          </button>

          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          {/* RESIZE: the slider sets the logo's width as a percent of the box */}
          <div className="flex flex-col gap-1">
            <label htmlFor="logo-size-slider" className="text-sm font-medium text-smallHeader">
              Logo size
            </label>
            <input
              id="logo-size-slider"
              type="range"
              min={10}
              max={80}
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
              disabled={!logoUrl}
              className="h-11 w-full accent-primary disabled:opacity-50"
            />
          </div>

          {/* Other controls */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={!logoUrl}
              className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-sm font-medium text-smallHeader hover:bg-gray-50 disabled:opacity-50"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={!logoUrl}
              className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-sm font-medium text-smallHeader hover:bg-gray-50 disabled:opacity-50"
            >
              Remove logo
            </button>
            <Dialog.Close className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-sm font-medium text-smallHeader hover:bg-gray-50">
              Close
            </Dialog.Close>
          </div>

          <Dialog.Description className="text-xs text-gray-600">
            PNG with a transparent background works best. This is a preview only — you&apos;ll
            upload your final artwork when you order.
          </Dialog.Description>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// What each prop should be (checked by React in development).
LogoPreviewModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  imageUrl: PropTypes.string,
  productName: PropTypes.string,
};
