import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useCompanyStore } from '../../store/companyStore';
import { useUIStore } from '../../store/uiStore';

const Topbar = () => {
  const navigate = useNavigate();
  const { currentCompany, clearCompany } = useCompanyStore();
  const { addTab } = useUIStore();
  const { user, signout } = useAuthStore();
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);

  const handleCompanyMasterClick = (e) => {
    const isCtrl = e.ctrlKey || e.metaKey;

    if (isCtrl) {
      const uniqueId = `company-master-${Date.now()}`;
      addTab({
        id: uniqueId,
        componentId: 'company-master',
        title: 'Company Master',
        route: '/companies',
        forceNew: true
      });
    } else {
      addTab({
        id: 'company-master',
        componentId: 'company-master',
        title: 'Company Master',
        route: '/companies'
      });
    }

    setIsCompanyDropdownOpen(false);
  };

  const handleAddCompanyClick = () => {
    addTab({
      id: 'company-master',
      componentId: 'company-master',
      title: 'Company Master',
      route: '/companies'
    });
  };

  const handleLogout = () => {
    setIsProfileDropdownOpen(false);
    clearCompany();
    signout();
    navigate('/auth');
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user) return 'U';
    const first = user.firstName?.[0] || '';
    const last = user.lastName?.[0] || '';
    return (first + last).toUpperCase() || 'U';
  };

  // Get display name
  const getDisplayName = () => {
    if (!user) return 'User';
    return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || 'User';
  };

  return (
    <div className="h-[36px] bg-white flex items-center justify-between drag-region border-b border-gray-200 shrink-0 z-50">

      {/* LEFT - Company Dropdown or Add New Company */}
      <div className="flex items-center pl-2.5 h-full no-drag">
        {currentCompany ? (
          <div className="relative">
            <div
              onClick={() => setIsCompanyDropdownOpen(!isCompanyDropdownOpen)}
              className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-[4px] px-2 py-0.5 cursor-pointer hover:bg-blue-100 transition-colors"
            >
              <svg className="w-3 h-3 text-[#005fb8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
              </svg>
              <span className="text-[12px] font-semibold text-[#005fb8]">{currentCompany.name}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
              <svg
                className={`w-3 h-3 text-[#005fb8] transition-transform duration-200 ${isCompanyDropdownOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
              </svg>
            </div>

            {isCompanyDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsCompanyDropdownOpen(false)} />
                <div className="absolute left-0 top-[36px] w-[200px] bg-white border border-gray-200 rounded-b-lg shadow-lg z-50 overflow-hidden">
                  <button
                    onClick={handleCompanyMasterClick}
                    className="w-full px-4 py-2 flex items-center gap-2.5 text-xs text-gray-700 hover:bg-gray-100 transition-colors text-left font-medium"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                    </svg>
                    Open Company Master
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            onClick={handleAddCompanyClick}
            className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 rounded-[4px] px-2 py-0.5 hover:bg-orange-100 transition-colors cursor-pointer"
          >
            <svg className="w-3 h-3 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            <span className="text-[12px] font-semibold text-orange-500">Add New Company</span>
          </button>
        )}
      </div>

      {/* CENTER - Support */}
      <div className="text-xs text-gray-600 flex items-center font-medium">
        <svg className="w-3.5 h-3.5 mr-1.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
        </svg>
        Customer Support: +91 9909552128
      </div>

      {/* RIGHT - Help + Profile */}
      <div className="flex h-full items-center no-drag">
        <div className="px-3 h-full flex items-center text-xs text-[#005fb8] font-medium cursor-default hover:bg-gray-100 transition-colors">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          Help
        </div>

        {/* Profile Dropdown */}
        <div className="relative h-full flex items-center">
          <div
            onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
            className="px-3 h-full flex items-center gap-1.5 font-medium border-x border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors text-xs select-none"
          >
            <div className="w-5 h-5 bg-blue-100 text-[#005fb8] rounded-full flex items-center justify-center text-[10px] font-bold">{getUserInitials()}</div>
            {getDisplayName()}
            <svg
              className={`w-3 h-3 ml-1 text-gray-500 transition-transform duration-200 ${isProfileDropdownOpen ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
            </svg>
          </div>

          {isProfileDropdownOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsProfileDropdownOpen(false)} />
              <div className="absolute right-0 top-[36px] w-[180px] bg-white border border-gray-200 rounded-b-lg shadow-lg z-50 overflow-hidden">
                {user && (
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-800 truncate">{getDisplayName()}</p>
                    <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 flex items-center gap-2.5 text-xs text-red-600 hover:bg-red-50 transition-colors text-left font-medium"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                  </svg>
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
};

export default Topbar;
