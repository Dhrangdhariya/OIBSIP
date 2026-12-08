import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <nav className="navbar admin-navbar">
        <span className="navbar-brand">🍕 Admin Panel</span>
        <div className="navbar-links">
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'active-link' : '')}>
            Orders
          </NavLink>
          <NavLink to="/admin/inventory" className={({ isActive }) => (isActive ? 'active-link' : '')}>
            Inventory
          </NavLink>
          <span className="navbar-user">{admin?.name}</span>
          <button type="button" onClick={handleLogout} className="btn-link">
            Log out
          </button>
        </div>
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
