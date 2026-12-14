import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { AppProvider } from "./i18n/AppContext.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <AppProvider>
    <App />
  </AppProvider>
);
