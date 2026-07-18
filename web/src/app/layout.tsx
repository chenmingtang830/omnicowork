import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OmniCowork",
  description:
    "Open-source multiplayer cowork — self-hosted, any agent, built-in version control.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <StoreProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <main className="min-h-svh px-6 py-6 md:px-8">{children}</main>
            </SidebarInset>
          </SidebarProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
