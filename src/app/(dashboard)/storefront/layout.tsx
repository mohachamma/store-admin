import type { ReactNode } from "react";
import { StorefrontTabs } from "./StorefrontTabs";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <StorefrontTabs />
      {children}
    </div>
  );
}
