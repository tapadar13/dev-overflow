"use client";
import { useState } from "react";

export default function Share({ path }: { path: string }) {
  const [label, setLabel] = useState("Copy link");
  async function copy() {
    const link = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setLabel("Link copied");
      setTimeout(() => setLabel("Copy link"), 2000);
    } catch {
      window.prompt("Copy question link", link);
    }
  }
  return <button className="text-dark400_light700 text-sm" aria-live="polite" onClick={copy}>{label}</button>;
}
