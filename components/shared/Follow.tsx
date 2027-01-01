"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setFollowing } from "@/lib/actions/follow.action";

export default function Follow({ kind, target, following }: {
  kind: "tag" | "question"; target: string; following: boolean | null;
}) {
  const [status, setStatus] = useState("");
  const router = useRouter();
  if (following === null) return <Link className="text-sm text-primary-500" href="/sign-in">Sign in to follow</Link>;
  async function toggle() {
    setStatus("Saving…");
    try {
      await setFollowing({ kind, target, enabled: !following });
      router.refresh();
      setStatus("");
    } catch {
      setStatus("Retry");
    }
  }
  return <button className="py-2 text-sm text-primary-500" aria-pressed={following}
    disabled={status === "Saving…"} onClick={toggle}>
    {status || (following ? "Unfollow" : "Follow")}
  </button>;
}
