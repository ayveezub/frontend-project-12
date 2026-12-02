import { Alert, Box, Button, Flex, Loader, Stack, TextInput } from "@mantine/core";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useChannels, useMessages } from "../api/queries.js";
import { useAuthStore } from "../store/authStore.js";
import { useChatStore } from "../store/chatStore.js";

function ChatPage() {
  const token = useAuthStore((state) => state.token);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const currentChannelId = useChatStore((state) => state.currentChannelId);
  const setCurrentChannel = useChatStore((state) => state.setCurrentChannel);

  const channelsQuery = useChannels();
  const channels = channelsQuery.data;
  const activeChannelId = currentChannelId ?? channels?.[0]?.id;
  const messagesQuery = useMessages(activeChannelId);
  const activeChannel = channels?.find((channel) => channel.id === activeChannelId);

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

  useEffect(() => {
    if (!currentChannelId && channels?.length) {
      setCurrentChannel(channels[0].id);
    }
  }, [channels, currentChannelId, setCurrentChannel]);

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
      {!isLoading && !loadError && (
        <Flex gap="md" align="flex-start">
          <Box w={220} component="nav" aria-label="Channels">
            <Stack gap="xs">
              {channels?.map((channel) => (
                <Button
                  key={channel.id}
                  fullWidth
                  variant={channel.id === activeChannelId ? "filled" : "default"}
                  onClick={() => setCurrentChannel(channel.id)}
                >
                  {channel.name}
                </Button>
              ))}
            </Stack>
          </Box>
          <Box style={{ flex: 1 }}>
            {activeChannel && <h2>{`# ${activeChannel.name}`}</h2>}
            <ul>
              {messagesQuery.data?.map((message) => (
                <li key={message.id}>
                  <b>{message.username}</b>
                  <p>{message.body}</p>
                </li>
              ))}
            </ul>
            {/* Sending messages is a later step; the form is layout only. */}
            <form onSubmit={(event) => event.preventDefault()}>
              <TextInput label="Message" placeholder="Write a message..." />
              <Button type="submit">Send</Button>
            </form>
          </Box>
        </Flex>
      )}
    </div>
  );
}

export default ChatPage;
