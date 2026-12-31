import { AppSidebar } from "@/components/layout/app-sidebar";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { NoiDungTheoBoPhan } from "@/components/layout/noi-dung-theo-bo-phan";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default function ClientLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset className="min-w-0">
                <DashboardHeader />
                <NoiDungTheoBoPhan>{children}</NoiDungTheoBoPhan>
            </SidebarInset>
        </SidebarProvider>
    );
}
