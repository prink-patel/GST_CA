import React from 'react';
import { Outlet } from 'react-router-dom';
import Topbar from './Topbar';
import Sidebar from './Sidebar';
import TabBar from './TabBar';
import TabContent from './TabContent';

const Layout = () => {
  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-ui-bg font-sans">
      {/* Topbar */}
      <Topbar />

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 bg-white border-l border-gray-300 overflow-hidden">
          {/* Tab Bar */}
          <TabBar />

          {/* Tab Content */}
          <TabContent />
        </main>
      </div>

      {/* Outlet for nested routes */}
      <Outlet />
    </div>
  );
};

export default Layout;
