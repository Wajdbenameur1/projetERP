import React from 'react';
import userProfile from '../assets/images/profile/user-1.jpg';

const Header = () => {
  return (
    <header className="app-header">
      <nav className="navbar navbar-expand-lg navbar-light">
        <ul className="navbar-nav">
          <li className="nav-item d-block d-xl-none">
            <a className="nav-link sidebartoggler" id="headerCollapse" href="#">
              <i className="ti ti-menu-2"></i>
            </a>
          </li>
          <li className="nav-item dropdown">
            <a href="#" className="nav-link" id="drop1" data-bs-toggle="dropdown" aria-expanded="false">
              <i className="ti ti-bell"></i>
              <div className="notification bg-primary rounded-circle"></div>
            </a>
            <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="drop1">
              <li><a className="dropdown-item" href="#">Item 1</a></li>
              <li><a className="dropdown-item" href="#">Item 2</a></li>
            </ul>
          </li>
        </ul>
        <div className="navbar-collapse justify-content-end px-0" id="navbarNav">
          <ul className="navbar-nav flex-row ms-auto align-items-center justify-content-end">
            <li className="nav-item dropdown">
              <a href="#" className="nav-link" id="drop2" data-bs-toggle="dropdown" aria-expanded="false">
                <img src={userProfile} alt="User" width="35" height="35" className="rounded-circle" />
              </a>
              <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="drop2">
                <li><a className="dropdown-item" href="#"><i className="ti ti-user fs-6"></i> My Profile</a></li>
                <li><a className="dropdown-item" href="#"><i className="ti ti-mail fs-6"></i> My Account</a></li>
                <li><a className="dropdown-item" href="#"><i className="ti ti-list-check fs-6"></i> My Task</a></li>
                <li><a className="dropdown-item btn btn-outline-primary mx-3 mt-2 d-block" href="/authentication-end">Logout</a></li>
              </ul>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
};

export default Header;