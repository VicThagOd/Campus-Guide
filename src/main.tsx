
  import { createRoot } from "react-dom/client";
  import App from "./app/App";
  import "./styles/index.css";
  import { initAnalytics } from "./lib/analytics";
  import { initTheme } from "./lib/theme";

  initTheme();
  initAnalytics();
  createRoot(document.getElementById("root")!).render(<App />);
  
