// React 18 forwards the lowercase HTML attribute. React 19 knows the DOM property.
import { version } from "react";

const priorityAttribute = Number.parseInt(version, 10) >= 19 ? "fetchPriority" : "fetchpriority";

export function imagePriority(high) {
  return { [priorityAttribute]: high ? "high" : "auto" };
}
