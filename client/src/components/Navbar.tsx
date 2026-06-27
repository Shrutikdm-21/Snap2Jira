import { Link, useLocation } from "react-router-dom";
import { Bug, Settings } from "lucide-react";

export function Navbar() {
  const location = useLocation();
  const isSettings = location.pathname === "/settings";

  return (
    <nav className="navbar">
      <Link to="/" className="navbar__title" style={{ textDecoration: "none" }}>
        <Bug size={24} className="navbar__title-icon" />
        Bug Report Enhancer
      </Link>

      {isSettings ? (
        <Link to="/" className="navbar__link">
          <Bug size={16} />
          Bug Report
        </Link>
      ) : (
        <Link
          to="/settings"
          className="navbar__link"
        >
          <Settings size={16} />
          Settings
        </Link>
      )}
    </nav>
  );
}
