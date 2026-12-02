import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "../store/authStore.js";
import { request } from "./request.js";

// Server state for the chat page. Queries stay idle without a token,
// so an unauthenticated visitor never hits /channels or /messages.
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
