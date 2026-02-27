// import { Outlet, Navigate } from "react-router-dom";
// import { useAuth } from "@/contexts/AuthContext";
// import { AppSidebar } from "@/components/AppSidebar";
// import { Navbar } from "@/components/Navbar";

// export default function DashboardLayout() {
//   const { isAuthenticated } = useAuth();

//   if (!isAuthenticated) return <Navigate to="/login" replace />;

//   return (
//     <div className="flex h-screen w-full overflow-hidden">
//       <div className="flex-none h-full">
//         <AppSidebar />
//       </div>
//       <div className="flex flex-1 flex-col overflow-hidden">
//         {/* <Navbar title="Agentic AI Interview Platform" /> */}
//         <main className="flex-1 p-6 overflow-auto">
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   );
// }

import { Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";
import { Menu, X } from "lucide-react";
import { useState } from "react";

export default function DashboardLayout() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* ───────── Desktop Sidebar ───────── */}
      <div className="hidden md:flex h-full">
        <AppSidebar />
      </div>

      {/* ───────── Mobile Sidebar Overlay ───────── */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* ───────── Mobile Sidebar Drawer ───────── */}
      <div
        className={`fixed top-0 left-0 z-50 h-full w-64 transform bg-sidebar transition-transform duration-300 ease-in-out md:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AppSidebar onClose={() => setIsOpen(false)} />
      </div>

      {/* ───────── Main Content ───────── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navbar (Mobile Only) */}
        <div className="flex items-center justify-between border-b px-4 py-3 md:hidden">
          <button
            onClick={() => setIsOpen(true)}
            className="rounded-lg p-2 hover:bg-muted transition"
          >
            <Menu className="h-5 w-5" />
          </button>

          <h1 className="text-sm font-semibold">Agentic AI</h1>

          <div className="w-8" />
        </div>

        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
