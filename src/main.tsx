
  import { createRoot } from "react-dom/client";
  import App from "./app/App";
  import "./styles/index.css";
  import { initAnalytics } from "./lib/analytics";
  import { initTheme } from "./lib/theme";

  initTheme();
  initAnalytics();

  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.update().catch(() => {}));
    }).catch(() => {});
  }

  createRoot(document.getElementById("root")!).render(<App />);
  
