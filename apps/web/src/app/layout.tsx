import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

export const metadata: Metadata = {
  title: "OmniCowork",
  description:
    "A local-first work manager that keeps agent work running, reviewable, and recoverable.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <main className="min-h-svh px-4 py-5 sm:px-6 md:px-8">{children}</main>
            </SidebarInset>
          </SidebarProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
