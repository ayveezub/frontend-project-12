import { Alert, Loader } from "@mantine/core";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useChannels, useMessages } from "../api/queries.js";
import { useAuthStore } from "../store/authStore.js";

function ChatPage() {
  const token = useAuthStore((state) => state.token);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const channelsQuery = useChannels();
  const messagesQuery = useMessages();

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
    }
  }, [token, navigate]);

  useEffect(() => {
    if (channelsQuery.error?.status === 401 || messagesQuery.error?.status === 401) {
      clearAuth();
    }
  }, [channelsQuery.error, messagesQuery.error, clearAuth]);

  const isLoading = channelsQuery.isLoading || messagesQuery.isLoading;
  const loadError = [channelsQuery.error, messagesQuery.error].find(
    (error) => error && error.status !== 401,
  );

  // The heading always renders so init(socket) markup contains "Hexlet Chat".
  // An unauthenticated visitor is redirected after mount.
  return (
    <div>
      <h1>Hexlet Chat</h1>
      {isLoading && (
        <output>
          <Loader size="sm" />
          Loading...
        </output>
      )}
      {loadError && (
        <Alert role="alert" color="red">
          Failed to load chat data
        </Alert>
      )}
    </div>
  );
}

export default ChatPage;
