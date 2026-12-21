import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Mail, Lock, User, AlertCircle, GraduationCap, Users, Award, Sun, Moon } from 'lucide-react';
import JUSTbg from '@/assets/JUSTbg.jpg';
import JUSTlogo from '@/assets/JUST_logo.jpg';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function Auth() {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    document.documentElement.classList.toggle('dark', initialTheme === 'dark');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      loginSchema.parse({ email: loginEmail, password: loginPassword });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: { [key: string]: string } = {};
        err.errors.forEach((error) => {
          const field = error.path[0] as string;
          fieldErrors[`login_${field}`] = error.message;
        });
        setErrors(fieldErrors);
        return;
      }
    }

    setLoading(true);
    
    // First check if the user is banned before signing in
    const normalizedEmail = loginEmail.toLowerCase().trim();
    const { data: profileData } = await supabase
      .from('profiles')
      .select('is_banned')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (profileData?.is_banned) {
      setLoading(false);
      toast({
        variant: 'destructive',
        title: 'Account Banned',
        description: 'Your account has been banned. Please contact administration.',
      });
      return;
    }

    const { error } = await signIn(loginEmail, loginPassword);
    setLoading(false);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message || 'Invalid email or password',
      });
    } else {
      toast({
        title: 'Welcome back!',
        description: 'You have successfully logged in.',
      });
      navigate('/');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      signupSchema.parse({ fullName: signupName, email: signupEmail, password: signupPassword });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: { [key: string]: string } = {};
        err.errors.forEach((error) => {
          const field = error.path[0] as string;
          fieldErrors[`signup_${field}`] = error.message;
        });
        setErrors(fieldErrors);
        return;
      }
    }

    setLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupName);

    if (error) {
      setLoading(false);
      let message = error.message;
      if (message.includes('already registered')) {
        message = 'This email is already registered. Please sign in instead.';
      }
      toast({
        variant: 'destructive',
        title: 'Sign Up Failed',
        description: message,
      });
    } else {
      const { data: sessionData } = await supabase.auth.getSession();
      setLoading(false);
      if (sessionData.session) {
        toast({
          title: 'Account Created!',
          description: 'Welcome to JUST EduPortal.',
        });
        navigate('/');
      } else {
        toast({
          title: 'Check your email',
          description: 'We sent a confirmation link. Confirm your email, then sign in.',
        });
      }
    }
  };

  const getRoleHint = (email: string) => {
    if (email === 'admin@just.edu.bd') return { text: 'Admin account', icon: Award };
    if (email.endsWith('@student.just.edu.bd')) return { text: 'Student account', icon: GraduationCap };
    if (email.endsWith('@just.edu.bd')) return { text: 'Teacher account', icon: Users };
    return null;
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0 gradient-mesh pointer-events-none" />
      <div className="decorative-circle w-96 h-96 -top-48 -left-48 float" />
      <div className="decorative-circle w-72 h-72 -bottom-36 -right-36 float" style={{ animationDelay: '3s' }} />
      <div className="absolute inset-0 decorative-pattern pointer-events-none opacity-50" />

      {/* Theme Toggle */}
      <Button
        variant="outline"
        size="icon"
        onClick={toggleTheme}
        className="absolute top-4 right-4 z-50 bg-card/80 backdrop-blur-sm border-border/50 hover:bg-card"
      >
        {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
      </Button>

      {/* Left Side - Branding with Background Image (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12 overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${JUSTbg})` }}
        />
        {/* Overlay for better text readability - using fixed navy color */}
        <div className="absolute inset-0" style={{ backgroundColor: 'hsl(220 70% 20% / 0.75)' }} />
        <div className="absolute inset-0 opacity-10 decorative-pattern" />
        
        <div className="relative z-10 text-center space-y-8 max-w-lg">
          {/* Logo in glowing circle */}
          <div className="w-32 h-32 rounded-full mx-auto flex items-center justify-center pulse-glow overflow-hidden border-4 border-gold/50" style={{ background: 'linear-gradient(135deg, hsl(43 96% 56%) 0%, hsl(38 92% 50%) 100%)' }}>
            <img src={JUSTlogo} alt="JUST Logo" className="w-28 h-28 object-contain rounded-full" />
          </div>
          <div>
            <h1 className="text-5xl font-serif font-bold text-white mb-4 drop-shadow-lg">
              JUST EduPortal
            </h1>
            <p className="text-xl text-white/90 drop-shadow">
              Jashore University of Science and Technology
            </p>
          </div>
          <div className="space-y-4 pt-8">
            <div className="flex items-center gap-4 text-white/90 animate-fade-in stagger-1">
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-gold" />
              </div>
              <div className="text-left">
                <p className="font-medium text-white">Track Progress</p>
                <p className="text-sm text-white/70">Monitor syllabus completion</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-white/90 animate-fade-in stagger-2">
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                <Users className="w-6 h-6 text-gold" />
              </div>
              <div className="text-left">
                <p className="font-medium text-white">Collaborate</p>
                <p className="text-sm text-white/70">Connect with faculty & students</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-white/90 animate-fade-in stagger-3">
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                <Award className="w-6 h-6 text-gold" />
              </div>
              <div className="text-left">
                <p className="font-medium text-white">Achieve Excellence</p>
                <p className="text-sm text-white/70">Manage academic performance</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-full max-w-md animate-scale-in">
          {/* Mobile Logo */}
          <div className="text-center mb-8 lg:hidden">
            <div className="w-24 h-24 rounded-full mx-auto flex items-center justify-center shadow-xl pulse-glow overflow-hidden border-4 border-gold/50" style={{ background: 'linear-gradient(135deg, hsl(43 96% 56%) 0%, hsl(38 92% 50%) 100%)' }}>
              <img src={JUSTlogo} alt="JUST Logo" className="w-20 h-20 object-contain rounded-full" />
            </div>
            <h1 className="mt-4 text-3xl font-serif font-bold text-foreground">
              JUST EduPortal
            </h1>
            <p className="text-muted-foreground mt-2">
              Jashore University of Science and Technology
            </p>
          </div>

          <Card className="card-glass border-0 shadow-2xl">
            <CardHeader className="space-y-1 pb-6">
              <CardTitle className="text-3xl font-serif text-center">Welcome</CardTitle>
              <CardDescription className="text-center text-base">
                Sign in to access your educational portal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 p-1 bg-muted/50">
                  <TabsTrigger value="login" className="data-[state=active]:bg-card data-[state=active]:shadow-sm">
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="data-[state=active]:bg-card data-[state=active]:shadow-sm">
                    Sign Up
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="animate-fade-in">
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-sm font-medium">Email</Label>
                      <div className="relative group">
                        <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="your.email@just.edu.bd"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="pl-11 h-12 bg-background/50 border-border/50 focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                          required
                        />
                      </div>
                      {errors.login_email && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.login_email}
                        </p>
                      )}
                      {getRoleHint(loginEmail) && (
                        <div className="flex items-center gap-2 text-sm text-accent">
                          {(() => { const hint = getRoleHint(loginEmail); const Icon = hint?.icon; return Icon ? <Icon className="w-4 h-4" /> : null; })()}
                          {getRoleHint(loginEmail)?.text}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-sm font-medium">Password</Label>
                      <div className="relative group">
                        <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="pl-11 h-12 bg-background/50 border-border/50 focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                          required
                        />
                      </div>
                      {errors.login_password && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.login_password}
                        </p>
                      )}
                    </div>

                    <Button type="submit" className="w-full h-12 btn-gold text-base font-semibold" disabled={loading}>
                      <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup" className="animate-fade-in">
                  <form onSubmit={handleSignup} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name" className="text-sm font-medium">Full Name</Label>
                      <div className="relative group">
                        <User className="absolute left-3 top-3 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
                        <Input
                          id="signup-name"
                          type="text"
                          placeholder="Your full name"
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          className="pl-11 h-12 bg-background/50 border-border/50 focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                          required
                        />
                      </div>
                      {errors.signup_fullName && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.signup_fullName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-sm font-medium">Email</Label>
                      <div className="relative group">
                        <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="your.email@just.edu.bd"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          className="pl-11 h-12 bg-background/50 border-border/50 focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                          required
                        />
                      </div>
                      {errors.signup_email && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.signup_email}
                        </p>
                      )}
                      {getRoleHint(signupEmail) && (
                        <div className="flex items-center gap-2 text-sm text-accent">
                          {(() => { const hint = getRoleHint(signupEmail); const Icon = hint?.icon; return Icon ? <Icon className="w-4 h-4" /> : null; })()}
                          {getRoleHint(signupEmail)?.text}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-sm font-medium">Password</Label>
                      <div className="relative group">
                        <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
                        <Input
                          id="signup-password"
                          type="password"
                          placeholder="••••••••"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          className="pl-11 h-12 bg-background/50 border-border/50 focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                          required
                        />
                      </div>
                      {errors.signup_password && (
                        <p className="text-sm text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {errors.signup_password}
                        </p>
                      )}
                    </div>

                    <div className="bg-muted/50 p-4 rounded-xl border border-border/50">
                      <p className="text-sm font-medium text-foreground mb-2">Email determines your role:</p>
                      <ul className="space-y-1.5 text-sm text-muted-foreground">
                        <li className="flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-accent" />
                          <code className="text-xs bg-background px-2 py-0.5 rounded">@student.just.edu.bd</code>
                          <span>→ Student</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-accent" />
                          <code className="text-xs bg-background px-2 py-0.5 rounded">@just.edu.bd</code>
                          <span>→ Teacher</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-accent" />
                          <code className="text-xs bg-background px-2 py-0.5 rounded">admin@just.edu.bd</code>
                          <span>→ Admin</span>
                        </li>
                      </ul>
                    </div>

                    <Button type="submit" className="w-full h-12 btn-gold text-base font-semibold" disabled={loading}>
                      <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            © {new Date().getFullYear()} JUST EduPortal. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
