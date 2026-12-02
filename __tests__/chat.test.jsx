import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";

import { useAuthStore } from "../src/store/authStore.js";
import { useChatStore } from "../src/store/chatStore.js";
import renderApp from "./helpers/renderApp.jsx";
import { channelsResolver, messagesResolver } from "./mocks/handlers.js";
import { server } from "./mocks/server.js";

describe("chat page", () => {
  beforeEach(() => {
    channelsResolver.mockClear();
    messagesResolver.mockClear();
    // setState goes through persist and writes to localStorage,
    // so clear the storage after the store has been reset.
    useAuthStore.setState({ token: null, username: null });
    useChatStore.setState({ currentChannelId: null });
    localStorage.clear();
  });

  test("visitor without a token is redirected and does not request chat data", async () => {
    await renderApp({ path: "/" });

    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(channelsResolver).not.toHaveBeenCalled();
    expect(messagesResolver).not.toHaveBeenCalled();
  });

  test("authorized user sees channels and first channel messages", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    await renderApp({ path: "/" });

    expect(await screen.findByRole("heading", { name: "Hexlet Chat" })).toBeInTheDocument();
    expect(await screen.findByText("general")).toBeInTheDocument();
    expect(screen.getByText("random")).toBeInTheDocument();

    expect(await screen.findByText("first message")).toBeInTheDocument();
    expect(screen.getByText("second message")).toBeInTheDocument();
    expect(screen.queryByText("random channel message")).not.toBeInTheDocument();
  });

  test("chat data requests include the saved token", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    await renderApp({ path: "/" });

    await waitFor(() => expect(channelsResolver).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(messagesResolver).toHaveBeenCalledTimes(1));
    expect(channelsResolver).toHaveBeenCalledWith("Bearer test-token");
    expect(messagesResolver).toHaveBeenCalledWith("Bearer test-token");
  });

  test("selecting a channel shows only its messages", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    const user = userEvent.setup();
    await renderApp({ path: "/" });

    expect(await screen.findByText("first message")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "random" }));

    expect(await screen.findByText("random channel message")).toBeInTheDocument();
    expect(screen.queryByText("first message")).not.toBeInTheDocument();
    expect(screen.queryByText("second message")).not.toBeInTheDocument();
  });

  test("message form is rendered", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    await renderApp({ path: "/" });

    expect(await screen.findByRole("textbox", { name: /message/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
  });

  test("shows a loading state while chat data is in flight", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    server.use(
      http.get("*/api/v1/channels", async () => {
        await delay(200);
        return HttpResponse.json([
          { id: "1", name: "general", removable: false },
          { id: "2", name: "random", removable: true },
        ]);
      }),
      http.get("*/api/v1/messages", async () => {
        await delay(200);
        return HttpResponse.json([]);
      }),
    );

    await renderApp({ path: "/" });

    expect(screen.getByRole("status")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });

  test("401 from the API clears auth and returns to login", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    server.use(
      http.get("*/api/v1/channels", () => new HttpResponse(null, { status: 401 })),
      http.get("*/api/v1/messages", () => new HttpResponse(null, { status: 401 })),
    );

    await renderApp({ path: "/" });

    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(useAuthStore.getState().token).toBeNull();
  });

  test("network error shows an error state", async () => {
    useAuthStore.setState({ token: "test-token", username: "admin" });
    server.use(
      http.get("*/api/v1/channels", () => HttpResponse.error()),
      http.get("*/api/v1/messages", () => HttpResponse.error()),
    );

    await renderApp({ path: "/" });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
