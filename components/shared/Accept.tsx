"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { chooseAnswer } from "@/lib/actions/answer.action";

export default function Accept({ answerId, accepted }: { answerId: string; accepted: boolean }) {
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function select() {
    setBusy(true);
    setError(false);
    try {
      await chooseAnswer({ answerId, path, remove: accepted });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <button disabled={busy} onClick={select} className="p-2 text-green-700 dark:text-green-400">
    {error ? "Retry selection" : accepted ? "✓ Accepted · Undo" : "Accept answer"}
  </button>;
}
