import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, User, Shield, Menu, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import justLogo from '@/assets/JUST_logo-2.jpg';

export const Header = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'teacher': return 'default';
      default: return 'secondary';
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <header className="university-header sticky top-0 z-50 shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-white flex items-center justify-center">
              <img src={justLogo} alt="JUST Logo" className="w-full h-full object-cover" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-serif font-bold text-primary-foreground">
                JUST PerfPortal
              </h1>
              <p className="text-xs text-primary-foreground/70">
                Faculty Performance Evaluation System
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              Dashboard
            </Link>
            {profile?.role === 'teacher' && (
              <Link to="/my-courses" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                My Courses
              </Link>
            )}
            {profile?.role === 'admin' && (
              <Link to="/admin" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                Admin Panel
              </Link>
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {/* Theme Toggle */}
                <ThemeToggle />


                {/* Profile Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2 hover:bg-primary-foreground/10">
                      <Avatar className="w-8 h-8 border-2 border-accent">
                        <AvatarImage src={profile?.avatar_url || ''} />
                        <AvatarFallback className="bg-accent text-accent-foreground text-sm">
                          {getInitials(profile?.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="hidden sm:block text-primary-foreground">
                        {profile?.full_name || 'User'}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="flex flex-col gap-1">
                      <span>{profile?.full_name}</span>
                      <span className="text-xs text-muted-foreground">{profile?.email}</span>
                      <Badge variant={getRoleBadgeVariant(profile?.role || 'normal')} className="w-fit mt-1">
                        {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
                      </Badge>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/profile')}>
                      <User className="mr-2 h-4 w-4" />
                      My Profile
                    </DropdownMenuItem>
                    {profile?.role === 'teacher' && (
                      <DropdownMenuItem onClick={() => navigate('/request-role')}>
                        <Shield className="mr-2 h-4 w-4" />
                        Request Admin Role
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Mobile menu button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden text-primary-foreground"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </Button>
              </>
            ) : (
              <Link to="/auth">
                <Button className="btn-gold">Sign In</Button>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && user && (
          <nav className="md:hidden py-4 border-t border-primary-foreground/20 animate-slide-down">
            <div className="flex flex-col gap-2">
              <Link
                to="/"
                className="px-4 py-2 text-primary-foreground hover:bg-primary-foreground/10 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
              {profile?.role === 'teacher' && (
                <Link
                  to="/my-courses"
                  className="px-4 py-2 text-primary-foreground hover:bg-primary-foreground/10 rounded-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My Courses
                </Link>
              )}
              {profile?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="px-4 py-2 text-primary-foreground hover:bg-primary-foreground/10 rounded-lg"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Admin Panel
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};
