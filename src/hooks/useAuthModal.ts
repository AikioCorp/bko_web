"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useAuthActions } from "./useAuthActions";

/** Resume opening a member form, leaving payment and submission to its own button. */
export function useAuthModal<T = undefined>(scope: string, isOpen: boolean, onClose: () => void, message: string, initialPayload?: T) {
  const authenticated = useAuthStore(s => s.isAuthenticated);
  const [resumed, setResumed] = useState(false);
  const [savedPayload, setSavedPayload] = useState<T | undefined>();
  const prompt = useAuthActions(scope, { open: (payload?: T) => { setSavedPayload(payload); setResumed(true); } });
  useEffect(() => {
    if (isOpen && !authenticated) { prompt("open", [initialPayload], message); onClose(); }
  }, [isOpen, authenticated]);
  return {
    visible: authenticated && (isOpen || resumed),
    payload: resumed ? savedPayload : initialPayload,
    close: () => { setResumed(false); onClose(); },
  };
}
