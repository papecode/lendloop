"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function getServerToday() {
  return "";
}

export function useToday() {
  return useSyncExternalStore(subscribe, getToday, getServerToday);
}
