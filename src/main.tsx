
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

  createRoot(document.getElementById("root")!).render(<App />);

  const isMiniProgramWebView = new URLSearchParams(window.location.search).has("memorygarden_mp");

  if ("serviceWorker" in navigator && isMiniProgramWebView) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    });
    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
    }
  }

  if ("serviceWorker" in navigator && import.meta.env.PROD && !isMiniProgramWebView) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline support is optional; the app still works if registration fails.
      });
    });
  }
  
