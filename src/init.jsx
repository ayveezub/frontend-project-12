import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, StaticRouter } from "react-router-dom";
import App from "./App.jsx";
import "@mantine/core/styles.css";

const Router = typeof document === "undefined" ? StaticRouter : BrowserRouter;

const init = async (socket) => {
  socket.on("connect", () => {
    // Reconnect / presence handling will live here.
  });

  // A client per init() call keeps the cache isolated between tests.
  // Default backoff (1s, 2s, 4s) is too slow for feature tests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: import.meta.env.MODE === "test" ? { retry: false } : {},
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <Router>
          <App />
        </Router>
      </MantineProvider>
    </QueryClientProvider>
  );
};

export default init;
