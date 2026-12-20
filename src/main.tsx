import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// Versioned service-worker URL forces browsers with an older registration to
// discover the updated worker instead of waiting for the periodic SW check.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js?v=6", { updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch((error) => {
        console.error("Không thể cập nhật offline cache:", error);
      });
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
