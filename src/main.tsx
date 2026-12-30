import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { registerWorker } from "./update";
import "./style.css";

registerWorker();

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
