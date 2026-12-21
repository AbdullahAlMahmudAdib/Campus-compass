import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Shield, Clock, CheckCircle, XCircle, Send } from 'lucide-react';

interface RoleRequest {
  id: string;
  requested_role: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
}

export default function RequestRole() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [existingRequest, setExistingRequest] = useState<RoleRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.id && profile.role === 'teacher') {
      fetchExistingRequest();
    }
  }, [profile?.id, profile?.role]);

  const fetchExistingRequest = async () => {
    if (!profile?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('role_requests')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setExistingRequest(data);
    } catch (error) {
      console.error('Error fetching request:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!profile?.id || !profile?.email) return;
    
    setSubmitting(true);
    try {
      const { error } = await supabase.from('role_requests').insert({
        user_id: profile.id,
        requester_email: profile.email,
        requested_role: 'admin',
        status: 'pending',
      });

      if (error) throw error;

      toast({
        title: 'Request Submitted',
        description: 'Your request to become an admin has been submitted for review.',
      });

      fetchExistingRequest();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="gap-1">
            <Clock className="w-3 h-3" />
            Pending Review
          </Badge>
        );
      case 'approved':
        return (
          <Badge className="gap-1 bg-green-600">
            <CheckCircle className="w-3 h-3" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Redirect if not teacher (after all hooks have run)
  if (profile && profile.role !== 'teacher') {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Request Admin Role</h1>
        <p className="text-muted-foreground mt-2">
          Submit a request to upgrade your account to admin privileges
        </p>
      </div>

      {existingRequest ? (
        <Card>
          <CardHeader>
            <CardTitle>Your Request Status</CardTitle>
            <CardDescription>
              You have already submitted a role request
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <p className="font-medium">Requested Role</p>
                <p className="text-muted-foreground capitalize">{existingRequest.requested_role}</p>
              </div>
              {getStatusBadge(existingRequest.status)}
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Submitted On</p>
                <p className="font-medium">
                  {new Date(existingRequest.created_at).toLocaleDateString()}
                </p>
              </div>
              {existingRequest.reviewed_at && (
                <div>
                  <p className="text-muted-foreground">Reviewed On</p>
                  <p className="font-medium">
                    {new Date(existingRequest.reviewed_at).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            {existingRequest.status === 'pending' && (
              <p className="text-sm text-muted-foreground text-center pt-4">
                Your request is being reviewed by an administrator. You will be notified once a decision is made.
              </p>
            )}

            {existingRequest.status === 'rejected' && (
              <div className="pt-4">
                <Button onClick={handleSubmitRequest} disabled={submitting} className="w-full btn-gold">
                  <Send className="w-4 h-4 mr-2" />
                  Submit New Request
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Become an Administrator</CardTitle>
            <CardDescription>
              Administrators can manage syllabi, approve role requests, and oversee the education system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h4 className="font-medium">Admin Privileges Include:</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Approve or reject role upgrade requests
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Create and manage academic syllabi
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Add subjects and assign teachers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Manage topic lists for each subject
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  View all teacher progress reports
                </li>
              </ul>
            </div>

            <Button onClick={handleSubmitRequest} disabled={submitting} className="w-full btn-gold">
              <Send className="w-4 h-4 mr-2" />
              {submitting ? 'Submitting...' : 'Submit Request'}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Your request will be reviewed by an existing administrator. 
              You will receive a notification once a decision is made.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
