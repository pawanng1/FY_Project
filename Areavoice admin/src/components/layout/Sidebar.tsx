import { Link, useLocation } from 'react-router';
import { 
  Home, 
  Inbox, 
  Building2, 
  Users, 
  BarChart3, 
  Settings, 
  ChevronLeft,
  Layers,
  Trash2
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../ui/utils';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const menuItems = [
  { icon: Home, label: 'Dashboard', path: '/' },
  { icon: Inbox, label: 'Complaints', path: '/complaints' },
  { icon: Building2, label: 'Departments', path: '/departments' },
  { icon: Users, label: 'Workers', path: '/workers' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: Trash2, label: 'Lifecycle', path: '/settings?tab=lifecycle' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export const Sidebar = ({ isCollapsed, onToggle }: SidebarProps) => {
  const location = useLocation();

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 240 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="fixed left-0 top-0 h-screen bg-white border-r border-[#E5E7EB] z-30 flex flex-col"
    >
      {/* Logo Section */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#E5E7EB]">
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] rounded-lg flex items-center justify-center">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1F2937]">AREAVOICE</h1>
              <p className="text-xs text-[#6B7280]">Admin Portal</p>
            </div>
          </motion.div>
        )}
        
        {isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-10 h-10 bg-gradient-to-br from-[#2563EB] to-[#1E40AF] rounded-lg flex items-center justify-center mx-auto"
          >
            <Layers className="w-6 h-6 text-white" />
          </motion.div>
        )}
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 py-6 px-3 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const currentFull = location.pathname + location.search;
            const isActive = item.path.includes('?')
              ? currentFull === item.path
              : (location.pathname === item.path && !location.search) || 
                (item.path !== '/' && !item.path.includes('?') && location.pathname.startsWith(item.path) && !location.search.includes('tab=lifecycle'));
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 relative group",
                    isActive 
                      ? "bg-[#2563EB] text-white shadow-sm" 
                      : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
                  )}
                >
                  {/* Active indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  
                  <item.icon className={cn(
                    "w-5 h-5 flex-shrink-0",
                    isCollapsed ? "mx-auto" : ""
                  )} />
                  
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-sm font-medium"
                    >
                      {item.label}
                    </motion.span>
                  )}

                  {/* Tooltip for collapsed state */}
                  {isCollapsed && (
                    <div className="absolute left-full ml-2 px-3 py-1.5 bg-[#1F2937] text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                      {item.label}
                      <div className="absolute left-0 top-1/2 -translate-x-1 -translate-y-1/2 w-2 h-2 bg-[#1F2937] rotate-45"></div>
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Collapse Toggle Button */}
      <div className="p-3 border-t border-[#E5E7EB]">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[#6B7280] hover:text-[#1F2937] hover:bg-[#F3F4F6] rounded-lg transition-all"
        >
          <ChevronLeft className={cn(
            "w-5 h-5 transition-transform",
            isCollapsed && "rotate-180"
          )} />
          {!isCollapsed && <span className="text-sm font-medium">Collapse</span>}
        </button>
      </div>
    </motion.aside>
  );
};
