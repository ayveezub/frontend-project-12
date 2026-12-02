# Chat Page

## Requirements

* After logging in, and on every later visit to `/`, the app retrieves existing channels and messages from the server.
* The token from the auth store is sent in the `Authorization` header ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Authorization)) of every client request: `Authorization: Bearer <token>`.
* Server data (channels, messages) is loaded and cached with [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults).
* UI state — the currently selected channel, later also open modals — lives in a Zustand store and is not persisted.
* The main interface: a list of channels on the left, the chat and a form for entering new messages on the right.
* The `init(socket)` contract is unchanged: accept the socket, subscribe with `socket.on`, return a React element. The initial markup of `/` still contains `Hexlet Chat`.

## User Scenarios

### 1. Opening the Chat as an Authorized User

* The user has a token in the auth store (fresh login or rehydrated from `localStorage`).
* The user opens `/`.
* The app requests channels and messages with the Bearer token.
* While the requests are in flight the page shows loading indicators.
* When data arrives, channels are listed on the left and messages of the selected channel on the right.
* The first channel is selected by default.

### 2. Opening the Chat Without a Token

* Covered in [login.md](login.md): the user is redirected to `/login` after mount.
* No request is sent to `/channels` or `/messages`.

### 3. Selecting a Channel

* The user clicks a channel in the left list.
* The channel is highlighted and its messages are shown on the right.
* The selection is UI state only. It is not written to `localStorage`; after a reload the first channel is selected again.

### 4. Expired or Missing Token on the API

* A request to `/channels` or `/messages` answers `401`.
* The auth store is cleared and the user is redirected to `/login`.
* The existing token-redirect in `ChatPage` already covers this once `clearAuth()` runs.

### 5. Network Error

* The request fails without a response (server down, connection lost).
* The page shows an error state for the failed query.
* TanStack Query retries by default; a manual retry is available through the query's `refetch`.

## API Contract

Both endpoints require a valid token. They are the same routes the backend README documents.

### Channels

`GET /api/v1/channels`

Headers:

```
Authorization: Bearer <token>
```

Success (`200`):

```json
[
  { "id": "1", "name": "general", "removable": false },
  { "id": "2", "name": "random", "removable": true }
]
```

### Messages

`GET /api/v1/messages`

Headers:

```
Authorization: Bearer <token>
```

Success (`200`):

```json
[
  {
    "id": "10",
    "body": "hello",
    "channelId": "1",
    "username": "admin",
    "removable": true
  }
]
```

Errors: `401` when the token is missing or invalid. Ids are strings. Data is in-memory and resets when the server restarts.

## Server State — TanStack Query

The package is not in `package.json` yet:

```bash
npm install @tanstack/react-query
```

A single `QueryClient` is created in `src/init.jsx` and provided with `QueryClientProvider`. That keeps the Hexlet check entry point intact.

```jsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

const init = async (socket) => {
  socket.on("connect", () => {
    // Reconnect / presence handling will live here.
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
```

Shared request helper. `LoginPage` may later use it for `/login` as well; this step only requires the two GET routes.

```js
// src/api/request.js
export const request = async (path, { token, method = "GET", body } = {}) => {
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
};
```

Queries. `enabled: Boolean(token)` prevents a request from an unauthenticated visitor. One query holds all messages; messages of the open channel are picked with `select`.

```js
// src/api/queries.js
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "../store/authStore.js";
import { request } from "./request.js";

export const useChannels = () => {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["channels"],
    queryFn: () => request("/channels", { token }),
    enabled: Boolean(token),
  });
};

export const useMessages = (channelId) => {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["messages"],
    queryFn: () => request("/messages", { token }),
    enabled: Boolean(token),
    select: (data) => data.filter((message) => message.channelId === channelId),
  });
};
```

Default TanStack Query behavior applies ([important defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)): `staleTime: 0`, refetch on mount, window focus and reconnect, three retries. No global overrides are required for this step.

## UI State — Zustand

A second store, without `persist`. Selected channel and later modal state are session-only.

```js
// src/store/chatStore.js
import { create } from "zustand";

export const useChatStore = create((set) => ({
  currentChannelId: null,
  setCurrentChannel: (id) => set({ currentChannelId: id }),
}));
```

Default selection when the channel list arrives:

```jsx
const channels = useChannels().data;
const currentChannelId = useChatStore((s) => s.currentChannelId);
const setCurrentChannel = useChatStore((s) => s.setCurrentChannel);

useEffect(() => {
  if (!currentChannelId && channels?.length) {
    setCurrentChannel(channels[0].id);
  }
}, [channels, currentChannelId, setCurrentChannel]);
```

## Layout

```text
+-------------+------------------------------------------+
| Channels    | # general                                |
|             |                                          |
| * general   | admin: hello                             |
| * random    | admin: hi there                          |
|             |                                          |
|             | [ Write a message...            ] [Send] |
+-------------+------------------------------------------+
```

* Left: channel names; the active one is highlighted.
* Right: messages of the active channel, oldest first, and a form with a text input and a submit button.
* The form is part of the layout. Sending a message is a later step (see Out of Scope).

## Out of Scope

* Socket.IO cache updates: `newMessage`, `newChannel`, `renameChannel`, `removeChannel`, `removeMessage`.
* Creating, renaming and removing channels and messages.
* Modals (add / rename / remove channel).
