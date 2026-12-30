import type { ReactNode } from "react";

type IconName = "block" | "unblock" | "delete" | "deleteUnverified" | "search" | "sort";

const paths: Record<IconName, ReactNode> = {
  block: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  unblock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 7.5-2M12 14v3" /></>,
  delete: <><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></>,
  deleteUnverified: <><circle cx="9" cy="8" r="3" /><path d="M3 19a6 6 0 0 1 10-4.5M16 15l5 5m0-5-5 5" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  sort: <path d="m8 9 4-4 4 4M8 15l4 4 4-4" />,
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden="true" className="icon" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
