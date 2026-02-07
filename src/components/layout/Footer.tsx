import { Link } from 'react-router-dom';
import justLogo from '@/assets/JUST_logo-2.jpg';

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[hsl(220,40%,13%)] text-primary-foreground border-t border-primary-foreground/10">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo and Description */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-white flex items-center justify-center">
                <img src={justLogo} alt="JUST Logo" className="w-full h-full object-cover" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold">JUST PerfPortal</h3>
                <p className="text-xs text-primary-foreground/70">Faculty Performance Evaluation System</p>
              </div>
            </div>
            <p className="text-sm text-primary-foreground/80">
              A comprehensive platform for managing and evaluating faculty performance at Jashore University of Science and Technology.
            </p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-3">
            <h4 className="font-semibold text-accent">Quick Links</h4>
            <Link to="/" className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              Dashboard
            </Link>
            <Link to="/profile" className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              My Profile
            </Link>
            <Link to="/my-courses" className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              My Courses
            </Link>
          </div>

          {/* Contact Info */}
          <div className="flex flex-col gap-3">
            <h4 className="font-semibold text-accent">Contact</h4>
            <p className="text-sm text-primary-foreground/80">
              Jashore University of Science and Technology
            </p>
            <p className="text-sm text-primary-foreground/80">
              Jashore-7408, Bangladesh
            </p>
            <p className="text-sm text-primary-foreground/80">
              Email: info@just.edu.bd
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 pt-4 border-t border-primary-foreground/10 text-center">
          <p className="text-sm text-primary-foreground/60">
            © {currentYear} Jashore University of Science and Technology. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
