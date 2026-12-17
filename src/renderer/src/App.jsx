import { useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import Router from './router/Router';
import { useAuthStore } from './store/authStore';
import { useCompanyStore } from './store/companyStore';

function App() {
  const fetchCurrentCompany = useCompanyStore(
    (state) => state.fetchCurrentCompany
  );
  const { isAuthenticated, fetchCurrentUser } = useAuthStore();

  useEffect(() => {
    // Validate token on app load
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    // Fetch current company when authenticated
    if (isAuthenticated) {
      fetchCurrentCompany();
    }
  }, [isAuthenticated]);

  return (
    <HashRouter>
      <Router />
    </HashRouter>
  );
}

export default App;
