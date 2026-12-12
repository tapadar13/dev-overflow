const avatarHosts = new Set(["img.clerk.com", "images.clerk.dev", "avatars.githubusercontent.com", "lh3.googleusercontent.com"]);

export function avatarSource(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.port && !url.username && !url.password && avatarHosts.has(url.hostname)) return url.href;
  } catch {
    // Legacy profiles can contain missing or invalid URLs.
  }
  return "/assets/icons/avatar.svg";
}
