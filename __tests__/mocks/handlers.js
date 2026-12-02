import { http, HttpResponse } from "msw";
import { vi } from "vitest";

// Captures the login request body so a feature test can assert what the
// form actually sent, not only that the network layer was touched.
export const loginResolver = vi.fn();

export const loginHandler = http.post("*/api/v1/login", async ({ request }) => {
  const body = await request.json();
  loginResolver(body);

  return HttpResponse.json({
    token: "test-token",
    username: body.username,
  });
});

// Captures the Authorization header so a feature test can assert that the
// saved token was sent, not only that the endpoint was reached.
export const channelsResolver = vi.fn();

export const channelsHandler = http.get("*/api/v1/channels", ({ request }) => {
  channelsResolver(request.headers.get("Authorization"));

  return HttpResponse.json([
    { id: "1", name: "general", removable: false },
    { id: "2", name: "random", removable: true },
  ]);
});

export const messagesResolver = vi.fn();

export const messagesHandler = http.get("*/api/v1/messages", ({ request }) => {
  messagesResolver(request.headers.get("Authorization"));

  return HttpResponse.json([
    {
      id: "10",
      body: "first message",
      channelId: "1",
      username: "admin",
      removable: true,
    },
    {
      id: "11",
      body: "second message",
      channelId: "1",
      username: "admin",
      removable: true,
    },
    {
      id: "12",
      body: "random channel message",
      channelId: "2",
      username: "admin",
      removable: true,
    },
  ]);
});

export const handlers = [loginHandler, channelsHandler, messagesHandler];
