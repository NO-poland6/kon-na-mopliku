import * as React from "react";
import { createRoot } from "react-dom/client";
import App from "./kon_na_mopliku.canvas";

const el = document.getElementById("root");
if (el) createRoot(el).render(<App />);
