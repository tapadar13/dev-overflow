import Link from "next/link";
import { ReactNode } from "react";

export default function AuthorLink({ clerkId, className, children }: {
  clerkId: string;
  className: string;
  children: ReactNode;
}) {
  if (clerkId.startsWith("deleted-")) return <span className={className}>{children}</span>;
  return <Link href={`/profile/${clerkId}`} className={className}>{children}</Link>;
}
