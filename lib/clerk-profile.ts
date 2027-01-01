import type { UserJSON } from "@clerk/nextjs/server";

export function clerkProfile(data: UserJSON) {
  const primary = data.email_addresses.find((address) => address.id === data.primary_email_address_id);
  const email = (primary ?? data.email_addresses[0])?.email_address;
  if (!email) throw new Error("Clerk account has no email address");
  const username = data.username?.trim() || `member-${data.id}`;
  return {
    clerkId: data.id,
    username,
    email,
    name: [data.first_name, data.last_name].filter(Boolean).join(" ") || username,
    picture: data.image_url || "/assets/icons/avatar.svg",
  };
}
