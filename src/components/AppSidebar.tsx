// import {
//   LayoutDashboard,
//   FileText,
//   Users,
//   Briefcase,
//   LogOut,
// } from "lucide-react";
// import { NavLink, useLocation } from "react-router-dom";
// import { useAuth } from "@/contexts/AuthContext";
// import { useNavigate } from "react-router-dom";
// import { cn } from "@/lib/utils";

// const navItems = [
//   { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
//   {
//     title: "Create New Applicant",
//     path: "/create-applications",
//     icon: LayoutDashboard,
//   },
//   // { title: "Application Details", path: "/applications", icon: FileText },
//   { title: "Applicant Details", path: "/candidates", icon: Users },
//   { title: "Job Details", path: "/jobs", icon: Briefcase },
// ];

// export function AppSidebar() {
//   const location = useLocation();
//   const { logout } = useAuth();
//   const navigate = useNavigate();

//   const handleLogout = () => {
//     logout();
//     navigate("/login");
//   };

//   return (
//     <aside className="flex h-screen w-60 flex-col bg-sidebar text-sidebar-foreground">
//       <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
//         <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
//           <span className="text-sm font-bold text-primary-foreground">AI</span>
//         </div>
//         <span className="text-sm font-semibold tracking-tight text-sidebar-active-foreground">
//           Agentic AI
//         </span>
//       </div>

//       <nav className="flex-1 space-y-1 px-3 py-4">
//         {navItems.map((item) => (
//           <NavLink
//             key={item.path}
//             to={item.path}
//             className={cn(
//               "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
//               location.pathname === item.path
//                 ? "bg-sidebar-active text-sidebar-active-foreground"
//                 : "text-sidebar-foreground hover:bg-sidebar-hover",
//             )}
//           >
//             <item.icon className="h-4 w-4" />
//             {item.title}
//           </NavLink>
//         ))}
//       </nav>

//       <div className="border-t border-sidebar-border p-3">
//         <button
//           onClick={handleLogout}
//           className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-hover"
//         >
//           <LogOut className="h-4 w-4" />
//           Logout
//         </button>
//       </div>
//     </aside>
//   );
// }
import { LayoutDashboard, Users, Briefcase, LogOut } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onClose?: () => void;
}

const navItems = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  {
    title: "Create New Applicant",
    path: "/create-applications",
    icon: LayoutDashboard,
  },
  { title: "Applicant List", path: "/candidates", icon: Users },
  { title: "Job Details", path: "/jobs", icon: Briefcase },
];

export function AppSidebar({ onClose }: SidebarProps) {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground shadow-lg">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <span className="text-sm font-bold text-primary-foreground">AI</span>
        </div>
        <span className="text-sm font-semibold tracking-tight">Agentic AI</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
              // mark active if the current path starts with the nav item's path
              location.pathname.startsWith(item.path)
                ? "bg-sidebar-active text-sidebar-active-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-hover",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.title}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-hover"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
