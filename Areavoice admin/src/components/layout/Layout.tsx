import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { motion } from 'motion/react';

export const Layout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />
      <TopNav isCollapsed={isCollapsed} />
      
      <motion.main
        initial={false}
        animate={{ 
          marginLeft: isCollapsed ? '80px' : '240px',
          marginTop: '64px'
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="min-h-[calc(100vh-64px)] p-6"
      >
        <Outlet />
      </motion.main>
    </div>
  );
};
