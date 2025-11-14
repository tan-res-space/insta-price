
import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "./utils";
import { ShoppingCart, Heart, Sprout } from "lucide-react";

export default function Layout({ children, currentPageName }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-gray-50 font-sans">
      <header className="bg-white shadow-md sticky top-0 z-10 border-b-4 border-green-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <Link to={createPageUrl("Home")} className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-green-600 to-orange-600 p-2 rounded-lg shadow-lg">
                <Sprout className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-green-700 to-orange-600 bg-clip-text text-transparent">
                  InstaPrice
                </h1>
                <p className="text-xs text-gray-600 -mt-1">Fair Trade Platform</p>
              </div>
            </Link>
            
            <nav className="flex items-center gap-1 md:gap-4">
              <Link 
                to={createPageUrl("Home")} 
                className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                  currentPageName === "Home" 
                    ? "bg-green-100 text-green-700 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <span className="hidden md:inline">Price Checker</span>
                <ShoppingCart className="w-4 h-4 md:hidden" />
              </Link>
              <Link 
                to={createPageUrl("MyItems")} 
                className={`px-3 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${
                  currentPageName === "MyItems" 
                    ? "bg-green-100 text-green-700 shadow-sm" 
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Heart className="w-4 h-4" />
                <span className="hidden md:inline">My Items</span>
              </Link>
            </nav>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
      <footer className="bg-gradient-to-r from-green-600 to-orange-600 text-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-2">
              <Sprout className="w-5 h-5" />
              <h3 className="text-lg font-bold">InstaPrice - Fair Trade Platform</h3>
            </div>
            <p className="text-green-50 max-w-2xl mx-auto text-sm">
              Empowering Indian farmers by eliminating middlemen. Every direct purchase helps a farmer family live with dignity.
            </p>
            <p className="text-xs text-green-100">
              Prices are fetched in real-time and may vary. InstaPrice is an independent initiative for fair trade.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
