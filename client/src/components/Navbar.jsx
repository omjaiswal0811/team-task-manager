import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container nav-content">
        <Link to="/" className="brand">
          TaskTeam
        </Link>
        {user && (
          <div className="nav-links">
            <Link to="/">Dashboard</Link>
            <Link to="/projects">Projects</Link>
            <span className="user-name">{user.name}</span>
            <button onClick={handleLogout} className="btn-link">
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
