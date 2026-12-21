import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Shield, Users, BookOpen, Plus, Check, X, Trash2, 
  GraduationCap, Calendar, FileText, Ban, UserCheck, Star 
} from 'lucide-react';
import { StarRating } from '@/components/reviews/StarRating';
import { ReviewList } from '@/components/reviews/ReviewList';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

interface RoleRequest {
  id: string;
  user_id: string;
  requester_email: string;
  requested_role: string;
  status: string;
  created_at: string;
}

interface Teacher {
  id: string;
  email: string;
  full_name: string | null;
  department: string | null;
  designation: string | null;
  is_banned: boolean;
  banned_at: string | null;
}

interface Syllabus {
  id: string;
  year: string;
  semester: string;
  created_at: string;
}

interface Subject {
  id: string;
  subject_name: string;
  subject_code: string | null;
  credits: number | null;
  syllabus_id: string;
  teacher_id: string | null;
  teacher?: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

interface Topic {
  id: string;
  topic_text: string;
  order_index: number;
  subject_id: string;
}

interface AdminReview {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  user_name: string | null;
  user_email: string;
  subject_name: string;
  teacher_name: string | null;
  teacher_id: string;
}

interface TeacherRatingSummary {
  teacher_id: string;
  teacher_name: string | null;
  teacher_email: string;
  avg_rating: number;
  total_reviews: number;
}

export default function AdminPanel() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [roleRequests, setRoleRequests] = useState<RoleRequest[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [allReviews, setAllReviews] = useState<AdminReview[]>([]);
  const [teacherSummaries, setTeacherSummaries] = useState<TeacherRatingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  
  // Form states
  const [newSyllabusYear, setNewSyllabusYear] = useState('');
  const [newSyllabusSemester, setNewSyllabusSemester] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [newSubjectCredits, setNewSubjectCredits] = useState('3');
  const [selectedSyllabusId, setSelectedSyllabusId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [newTopics, setNewTopics] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  
  const [syllabusDialogOpen, setSyllabusDialogOpen] = useState(false);
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const [topicsDialogOpen, setTopicsDialogOpen] = useState(false);

  // Fetch admin data once the admin profile is available
  useEffect(() => {
    if (profile?.role === 'admin') {
      fetchData();
    }
  }, [profile?.role]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch role requests
      const { data: requestsData } = await supabase
        .from('role_requests')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      setRoleRequests(requestsData || []);

      // Fetch teachers
      const { data: teachersData } = await supabase
        .from('profiles')
        .select('id, email, full_name, department, designation, is_banned, banned_at')
        .eq('role', 'teacher');

      setTeachers(teachersData || []);

      // Fetch syllabi
      const { data: syllabiData } = await supabase
        .from('syllabi')
        .select('*')
        .order('year', { ascending: true });

      setSyllabi(syllabiData || []);

      // Fetch subjects with teachers
      const { data: subjectsData } = await supabase
        .from('subjects')
        .select('*, teacher:profiles(id, full_name, email)')
        .order('subject_name', { ascending: true });

      setSubjects(subjectsData || []);

      // Fetch topics
      const { data: topicsData } = await supabase
        .from('topics')
        .select('*')
        .order('order_index', { ascending: true });

      setTopics(topicsData || []);

      // Fetch all reviews with user and teacher info
      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('*, reviewer:profiles!reviews_user_id_fkey(full_name, email), subject:subjects!reviews_subject_id_fkey(subject_name), teacher:profiles!reviews_teacher_id_fkey(full_name, email)')
        .order('created_at', { ascending: false });

      const formattedReviews: AdminReview[] = (reviewsData || []).map((r: any) => ({
        id: r.id,
        rating: r.rating,
        review_text: r.review_text,
        created_at: r.created_at,
        user_name: r.reviewer?.full_name || null,
        user_email: r.reviewer?.email || 'Unknown',
        subject_name: r.subject?.subject_name || 'Unknown',
        teacher_name: r.teacher?.full_name || null,
        teacher_id: r.teacher_id,
      }));

      setAllReviews(formattedReviews);

      // Compute per-teacher summaries
      const teacherMap: Record<string, { ratings: number[]; name: string | null; email: string }> = {};
      formattedReviews.forEach(r => {
        if (!teacherMap[r.teacher_id]) {
          teacherMap[r.teacher_id] = { ratings: [], name: r.teacher_name, email: '' };
        }
        teacherMap[r.teacher_id].ratings.push(r.rating);
        if (r.teacher_name) teacherMap[r.teacher_id].name = r.teacher_name;
      });

      // Get teacher emails from the teachers list
      const teacherEmails: Record<string, string> = {};
      (teachersData || []).forEach((t: any) => { teacherEmails[t.id] = t.email; });

      const summaries: TeacherRatingSummary[] = Object.entries(teacherMap).map(([tid, data]) => ({
        teacher_id: tid,
        teacher_name: data.name,
        teacher_email: teacherEmails[tid] || '',
        avg_rating: data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length,
        total_reviews: data.ratings.length,
      }));

      summaries.sort((a, b) => b.avg_rating - a.avg_rating);
      setTeacherSummaries(summaries);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRequest = async (request: RoleRequest) => {
    setProcessing(request.id);
    try {
      // Check if current approver is the super admin (admin@just.edu.bd)
      const isSuperAdmin = profile?.email === 'admin@just.edu.bd';
      
      // Update request status with approver info
      const { error: requestError } = await supabase
        .from('role_requests')
        .update({ 
          status: 'approved', 
          reviewed_by: profile?.id,
          reviewed_at: new Date().toISOString(),
          approver_is_super_admin: isSuperAdmin,
        })
        .eq('id', request.id);

      if (requestError) throw requestError;

      // Update user role - if becoming admin, mark if approved by super admin
      const updateData: any = { 
        role: request.requested_role as 'admin' | 'teacher' | 'normal' 
      };

      const { error: roleError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', request.user_id);

      if (roleError) throw roleError;

      // Send notification
      await supabase.from('notifications').insert({
        user_id: request.user_id,
        title: 'Role Request Approved',
        message: `Your request to become ${request.requested_role} has been approved.`,
        type: 'success',
      });

      toast({
        title: 'Request Approved',
        description: `${request.requester_email} is now a ${request.requested_role}.`,
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectRequest = async (request: RoleRequest) => {
    setProcessing(request.id);
    try {
      const { error: rejectError } = await supabase
        .from('role_requests')
        .update({ 
          status: 'rejected', 
          reviewed_by: profile?.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', request.id);

      if (rejectError) throw rejectError;

      await supabase.from('notifications').insert({
        user_id: request.user_id,
        title: 'Role Request Rejected',
        message: `Your request to become ${request.requested_role} has been rejected.`,
        type: 'error',
      });

      toast({
        title: 'Request Rejected',
        description: `Role request from ${request.requester_email} has been rejected.`,
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleCreateSyllabus = async () => {
    if (!newSyllabusYear || !newSyllabusSemester) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase.from('syllabi').insert({
        year: newSyllabusYear,
        semester: newSyllabusSemester,
        created_by: profile?.id,
      });

      if (error) throw error;

      toast({
        title: 'Syllabus Created',
        description: `${newSyllabusYear} - ${newSyllabusSemester} syllabus created successfully.`,
      });

      setNewSyllabusYear('');
      setNewSyllabusSemester('');
      setSyllabusDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleCreateSubject = async () => {
    if (!newSubjectName || !selectedSyllabusId) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase.from('subjects').insert({
        subject_name: newSubjectName,
        subject_code: newSubjectCode || null,
        credits: parseInt(newSubjectCredits) || 3,
        syllabus_id: selectedSyllabusId,
        teacher_id: selectedTeacherId || null,
      });

      if (error) throw error;

      toast({
        title: 'Subject Created',
        description: `${newSubjectName} has been added successfully.`,
      });

      setNewSubjectName('');
      setNewSubjectCode('');
      setNewSubjectCredits('3');
      setSelectedSyllabusId('');
      setSelectedTeacherId('');
      setSubjectDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleAddTopics = async () => {
    if (!newTopics.trim() || !selectedSubjectId) {
      toast({
        title: 'Error',
        description: 'Please select a subject and add topics.',
        variant: 'destructive',
      });
      return;
    }

    const topicLines = newTopics.split('\n').filter(line => line.trim());
    
    try {
      const existingTopics = topics.filter(t => t.subject_id === selectedSubjectId);
      const startIndex = existingTopics.length;

      const topicsToInsert = topicLines.map((topic, index) => ({
        topic_text: topic.trim(),
        subject_id: selectedSubjectId,
        order_index: startIndex + index,
      }));

      const { error } = await supabase.from('topics').insert(topicsToInsert);

      if (error) throw error;

      toast({
        title: 'Topics Added',
        description: `${topicLines.length} topics have been added.`,
      });

      setNewTopics('');
      setSelectedSubjectId('');
      setTopicsDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDeleteSyllabus = async (id: string) => {
    try {
      const { error } = await supabase.from('syllabi').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Syllabus Deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Subject Deleted' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleBanTeacher = async (teacherId: string, isBanned: boolean) => {
    if (!profile?.is_super_admin) {
      toast({
        title: 'Unauthorized',
        description: 'Only super admins can ban/unban teachers.',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(teacherId);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_banned: !isBanned,
          banned_at: !isBanned ? new Date().toISOString() : null,
          banned_by: !isBanned ? profile.id : null,
        })
        .eq('id', teacherId);

      if (error) throw error;

      toast({
        title: !isBanned ? 'Teacher Banned' : 'Teacher Unbanned',
        description: !isBanned 
          ? 'The teacher account has been banned.' 
          : 'The teacher account has been restored.',
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setProcessing(null);
    }
  };

  const getSyllabusLabel = (syllabusId: string) => {
    const syllabus = syllabi.find(s => s.id === syllabusId);
    return syllabus ? `${syllabus.year} - ${syllabus.semester}` : 'Unknown';
  };

  // Redirect if not admin (after all hooks have run)
  if (profile && profile.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary rounded-xl">
          <Shield className="w-8 h-8 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Admin Panel</h1>
          <p className="text-muted-foreground">Manage users, syllabi, and system settings</p>
        </div>
      </div>

      <Tabs defaultValue="requests" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
          <TabsTrigger value="requests" className="gap-2">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Role Requests</span>
            {roleRequests.length > 0 && (
              <Badge variant="destructive" className="ml-1">{roleRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="teachers" className="gap-2">
            <GraduationCap className="w-4 h-4" />
            <span className="hidden sm:inline">Teachers</span>
          </TabsTrigger>
          <TabsTrigger value="syllabi" className="gap-2">
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Syllabi</span>
          </TabsTrigger>
          <TabsTrigger value="subjects" className="gap-2">
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Subjects</span>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="gap-2">
            <Star className="w-4 h-4" />
            <span className="hidden sm:inline">Reviews</span>
            {allReviews.length > 0 && (
              <Badge variant="secondary" className="ml-1">{allReviews.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Role Requests Tab */}
        <TabsContent value="requests">
          <Card>
            <CardHeader>
              <CardTitle>Pending Role Requests</CardTitle>
              <CardDescription>Review and approve user role upgrade requests</CardDescription>
            </CardHeader>
            <CardContent>
              {roleRequests.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No pending role requests</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Requested Role</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roleRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.requester_email}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{request.requested_role}</Badge>
                        </TableCell>
                        <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            size="sm"
                            onClick={() => handleApproveRequest(request)}
                            disabled={processing === request.id}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleRejectRequest(request)}
                            disabled={processing === request.id}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Teachers Tab */}
        <TabsContent value="teachers">
          <Card>
            <CardHeader>
              <CardTitle>Teachers</CardTitle>
              <CardDescription>Manage faculty members {profile?.is_super_admin && '(Super Admin can ban accounts)'}</CardDescription>
            </CardHeader>
            <CardContent>
              {teachers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No teachers registered yet</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Designation</TableHead>
                      <TableHead>Status</TableHead>
                      {profile?.is_super_admin && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teachers.map((teacher) => (
                      <TableRow key={teacher.id} className={teacher.is_banned ? 'opacity-60' : ''}>
                        <TableCell className="font-medium">{teacher.full_name || 'N/A'}</TableCell>
                        <TableCell>{teacher.email}</TableCell>
                        <TableCell>{teacher.department || 'N/A'}</TableCell>
                        <TableCell>{teacher.designation || 'N/A'}</TableCell>
                        <TableCell>
                          {teacher.is_banned ? (
                            <Badge variant="destructive">Banned</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">Active</Badge>
                          )}
                        </TableCell>
                        {profile?.is_super_admin && (
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant={teacher.is_banned ? 'default' : 'destructive'}
                              onClick={() => handleBanTeacher(teacher.id, teacher.is_banned)}
                              disabled={processing === teacher.id}
                            >
                              {teacher.is_banned ? (
                                <>
                                  <UserCheck className="w-4 h-4 mr-1" />
                                  Unban
                                </>
                              ) : (
                                <>
                                  <Ban className="w-4 h-4 mr-1" />
                                  Ban
                                </>
                              )}
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Syllabi Tab */}
        <TabsContent value="syllabi">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Academic Syllabi</CardTitle>
                <CardDescription>Manage year and semester structure</CardDescription>
              </div>
              <Dialog open={syllabusDialogOpen} onOpenChange={setSyllabusDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="btn-gold">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Syllabus
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Syllabus</DialogTitle>
                    <DialogDescription>Add a new year and semester combination</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Year</Label>
                      <Select value={newSyllabusYear} onValueChange={setNewSyllabusYear}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1st Year">1st Year</SelectItem>
                          <SelectItem value="2nd Year">2nd Year</SelectItem>
                          <SelectItem value="3rd Year">3rd Year</SelectItem>
                          <SelectItem value="4th Year">4th Year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Semester</Label>
                      <Select value={newSyllabusSemester} onValueChange={setNewSyllabusSemester}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select semester" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1st Semester">1st Semester</SelectItem>
                          <SelectItem value="2nd Semester">2nd Semester</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setSyllabusDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleCreateSyllabus} className="btn-gold">Create</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {syllabi.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No syllabi created yet</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead>Semester</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {syllabi.map((syllabus) => (
                      <TableRow key={syllabus.id}>
                        <TableCell className="font-medium">{syllabus.year}</TableCell>
                        <TableCell>{syllabus.semester}</TableCell>
                        <TableCell>{new Date(syllabus.created_at).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteSyllabus(syllabus.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subjects Tab */}
        <TabsContent value="subjects">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Subjects & Topics</CardTitle>
                <CardDescription>Manage courses and assign teachers</CardDescription>
              </div>
              <div className="flex gap-2">
                <Dialog open={subjectDialogOpen} onOpenChange={setSubjectDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="btn-gold">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Subject
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Subject</DialogTitle>
                      <DialogDescription>Add a subject to a syllabus and assign a teacher</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Syllabus *</Label>
                        <Select value={selectedSyllabusId} onValueChange={setSelectedSyllabusId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select syllabus" />
                          </SelectTrigger>
                          <SelectContent>
                            {syllabi.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.year} - {s.semester}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Subject Name *</Label>
                        <Input
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          placeholder="e.g., Bangla"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Subject Code</Label>
                          <Input
                            value={newSubjectCode}
                            onChange={(e) => setNewSubjectCode(e.target.value)}
                            placeholder="e.g., BAN-101"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Credits</Label>
                          <Input
                            type="number"
                            value={newSubjectCredits}
                            onChange={(e) => setNewSubjectCredits(e.target.value)}
                            min="1"
                            max="6"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Assign Teacher</Label>
                        <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select teacher (optional)" />
                          </SelectTrigger>
                          <SelectContent>
                            {teachers.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.full_name || t.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setSubjectDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleCreateSubject} className="btn-gold">Create</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Dialog open={topicsDialogOpen} onOpenChange={setTopicsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <FileText className="w-4 h-4 mr-2" />
                      Add Topics
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Topics to Subject</DialogTitle>
                      <DialogDescription>Enter each topic on a new line</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Subject *</Label>
                        <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                          <SelectContent>
                            {subjects.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.subject_name} ({getSyllabusLabel(s.syllabus_id)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Topics (one per line)</Label>
                        <Textarea
                          value={newTopics}
                          onChange={(e) => setNewTopics(e.target.value)}
                          placeholder="Topic 1&#10;Topic 2&#10;Topic 3"
                          rows={8}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setTopicsDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleAddTopics} className="btn-gold">Add Topics</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {subjects.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No subjects created yet</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Syllabus</TableHead>
                      <TableHead>Teacher</TableHead>
                      <TableHead>Topics</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((subject) => (
                      <TableRow key={subject.id}>
                        <TableCell className="font-medium">{subject.subject_name}</TableCell>
                        <TableCell>{subject.subject_code || '-'}</TableCell>
                        <TableCell>{getSyllabusLabel(subject.syllabus_id)}</TableCell>
                        <TableCell>
                          {subject.teacher ? (
                            <span>{(subject.teacher as any)?.full_name || (subject.teacher as any)?.email}</span>
                          ) : (
                            <span className="text-muted-foreground">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {topics.filter(t => t.subject_id === subject.id).length} topics
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteSubject(subject.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews">
          <div className="space-y-6">
            {/* Teacher Rating Summaries */}
            <Card>
              <CardHeader>
                <CardTitle>Teacher Ratings Summary</CardTitle>
                <CardDescription>Average ratings across all subjects per teacher</CardDescription>
              </CardHeader>
              <CardContent>
                {teacherSummaries.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No reviews submitted yet</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Teacher</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Average Rating</TableHead>
                        <TableHead>Total Reviews</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teacherSummaries.map((summary) => (
                        <TableRow key={summary.teacher_id}>
                          <TableCell className="font-medium">{summary.teacher_name || 'N/A'}</TableCell>
                          <TableCell>{summary.teacher_email}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <StarRating value={Math.round(summary.avg_rating)} readonly size="sm" />
                              <span className="text-sm font-medium">{summary.avg_rating.toFixed(2)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{summary.total_reviews}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* All Individual Reviews */}
            <Card>
              <CardHeader>
                <CardTitle>All Student Reviews</CardTitle>
                <CardDescription>Individual reviews from students for teacher courses</CardDescription>
              </CardHeader>
              <CardContent>
                <ReviewList reviews={allReviews} showTeacher showSubject />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
