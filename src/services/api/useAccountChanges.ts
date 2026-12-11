import { useEffect, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { AppState } from "react-native";
import { io, type Socket } from "socket.io-client";
import { env } from "@/config/env";
import { getAccountSocketToken } from "./apiClient";

export function useForegroundApp() {
  const [appState, setAppState] = useState(AppState.currentState);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);
  return appState === "active" || appState == null;
}

export function useForegroundScreen() {
  const focused = useIsFocused();
  const foreground = useForegroundApp();
  return focused && foreground;
}

export function useAccountChanges({
  active, userId, event, events, refresh, updatedAt,
}: {
  active: boolean;
  userId?: string;
  event?: string;
  events?: readonly string[];
  refresh: (payload?: unknown, eventName?: string) => void;
  updatedAt: number;
}) {
  const socketRef = useRef<Socket | null>(null);
  const socketToken = useRef<string | null>(null);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!active || !userId || !env.apiBaseUrl) return;
    let disposed = false;
    const socket = io(env.apiBaseUrl.replace(/\/api$/, ""), {
      transports: ["websocket"],
      auth: (callback) => {
        void getAccountSocketToken().catch(() => null).then((token) => {
          if (disposed) return;
          socketToken.current = token;
          callback({ token });
        });
      },
    });
    socketRef.current = socket;
    socket.on("connect", () => {
      socket.emit("join", userId);
      refreshRef.current();
    });
    const eventNames = events ?? (event ? [event] : []);
    const listeners = eventNames.map((name) => {
      const listener = (payload: unknown) => refreshRef.current(payload, name);
      socket.on(name, listener);
      return { name, listener };
    });
    return () => {
      disposed = true;
      socketRef.current = null;
      listeners.forEach(({ name, listener }) => socket.off(name, listener));
      socket.disconnect();
    };
  }, [active, event, events, userId]);

  // A successful API request may have refreshed an expired token.
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    let disposed = false;
    void getAccountSocketToken().catch(() => null).then((token) => {
      if (!disposed && token && socketRef.current === socket && socketToken.current !== token) socket.disconnect().connect();
    });
    return () => { disposed = true; };
  }, [updatedAt]);
}
