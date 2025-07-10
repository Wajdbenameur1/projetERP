import React from 'react';
import { Button } from 'react-bootstrap';
import logo from '../assets/images/logos/logo-wrappixel.svg';

const Topstrip = () => {
  return (
    <div className="app-topstrip bg-dark py-6 px-3 w-100 d-lg-flex align-items-center justify-content-between">
      <div className="d-flex align-items-center justify-content-center gap-5 mb-2 mb-lg-0">
        <a className="d-flex justify-content-center" href="#">
          <img src={logo} alt="WrapPixel Logo" width="150" />
        </a>
      </div>
      <div className="d-lg-flex align-items-center gap-2">
        <h3 className="text-white mb-2 mb-lg-0 fs-5 text-center">Check Flexy Premium Version</h3>
        <div className="d-flex align-items-center justify-content-center gap-2">
          <div className="dropdown d-flex">
            <Button className="d-flex align-items-center gap-1" id="drop4">
              <i className="ti ti-shopping-cart fs-5"></i>
              Buy Now
              <i className="ti ti-chevron-down fs-5"></i>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Topstrip;