import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        🍕 Pizza Place
      </Link>
      <div className="navbar-links">
        {user ? (
          <>
            <Link to="/">Dashboard</Link>
            <Link to="/builder">Build Your Own</Link>
            <Link to="/orders">My Orders</Link>
            <Link to="/cart" className="cart-link">
              Cart{count > 0 && <span className="cart-badge">{count}</span>}
            </Link>
            <span className="navbar-user">Hi, {user.name.split(' ')[0]}</span>
            <button type="button" onClick={handleLogout} className="btn-link">
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
