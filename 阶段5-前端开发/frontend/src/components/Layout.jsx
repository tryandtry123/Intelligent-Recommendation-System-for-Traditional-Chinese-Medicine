import React from 'react';
import Navbar from './Navbar';

const Layout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-grow pt-24 pb-12 px-4">
                <div className="container">
                    {children}
                </div>
            </main>
            <footer className="bg-white border-t border-gray-100 py-8 mt-auto">
                <div className="container text-center text-gray-500 text-sm">
                    <p>© 2025 中医药智能推荐系统. All rights reserved.</p>
                    <p className="mt-2">传承精华 · 守正创新</p>
                </div>
            </footer>
        </div>
    );
};

export default Layout;
