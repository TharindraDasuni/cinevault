import Image from "next/image";
import type { User } from "@supabase/supabase-js";

interface UserAvatarProps {
  user: User;
  className?: string;
}

export default function UserAvatar({ user, className = "" }: UserAvatarProps) {
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : null;
  const initial = (user.email ?? "?").charAt(0).toUpperCase();

  if (avatarUrl) {
    return (
      <span
        className={`relative block shrink-0 overflow-hidden rounded-full ring-1 ring-neon-cyan/50 ${className}`}
      >
        <Image src={avatarUrl} alt="" fill unoptimized className="object-cover" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-neon-gradient font-bold text-void shadow-[0_0_14px_rgba(0,240,255,0.35)] ${className}`}
    >
      {initial}
    </span>
  );
}
