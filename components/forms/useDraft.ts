"use client";
import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

export function useDraft<T extends FieldValues>(form: UseFormReturn<T>, scope: string) {
  const { userId } = useAuth();
  const key = userId ? `draft:${userId}:${scope}` : "";
  const { reset, watch } = form;
  useEffect(() => {
    reset();
    if (!key) return;
    try {
      const saved = localStorage.getItem(key);
      if (saved) reset(JSON.parse(saved), { keepDefaultValues: true });
    } catch { /* Storage may be disabled. */ }
    const subscription = watch((values) => {
      try {
        localStorage.setItem(key, JSON.stringify(values));
      } catch { /* Keep editing when storage is full. */ }
    });
    return () => subscription.unsubscribe();
  }, [key, reset, watch]);
  return () => {
    try {
      if (key) localStorage.removeItem(key);
    } catch { /* Storage may be disabled. */ }
  };
}
