import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ReviewForm } from '@/components/reviews/ReviewForm';
import { ReviewList } from '@/components/reviews/ReviewList';
import { StarRating } from '@/components/reviews/StarRating';
import { ArrowLeft, Mail, BookOpen, CheckCircle, Clock, Star } from 'lucide-react';

interface Teacher {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  department: string | null;
  designation: string | null;
  bio: string | null;
}

interface SubjectWithProgress {
  id: string;
  subject_name: string;
  subject_code: string | null;
  credits: number;
  year: string;
  semester: string;
  totalTopics: number;
  completedTopics: number;
}

interface ExistingReview {
  id: string;
  rating: number;
  review_text: string | null;
  subject_id: string;
}

interface SubjectReviewDisplay {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  user_name: string | null;
  user_email: string;
  subject_name: string;
  teacher_name: string | null;
}

export default function TeacherProfile() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [subjects, setSubjects] = useState<SubjectWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [myReviews, setMyReviews] = useState<ExistingReview[]>([]);
  const [subjectReviews, setSubjectReviews] = useState<Record<string, SubjectReviewDisplay[]>>({});
  const [subjectAvgRatings, setSubjectAvgRatings] = useState<Record<string, number>>({});

  const fetchReviews = async () => {
    if (!id) return;
    
    // Fetch all reviews for this teacher
    const { data: reviewsData } = await supabase
      .from('reviews')
      .select('*, reviewer:profiles!reviews_user_id_fkey(full_name, email)')
      .eq('teacher_id', id)
      .order('created_at', { ascending: false });

    // Group reviews by subject and compute averages
    const grouped: Record<string, SubjectReviewDisplay[]> = {};
    const avgMap: Record<string, number> = {};
    const ratingGroups: Record<string, number[]> = {};

    (reviewsData || []).forEach((r: any) => {
      const subjectId = r.subject_id;
      if (!grouped[subjectId]) grouped[subjectId] = [];
      if (!ratingGroups[subjectId]) ratingGroups[subjectId] = [];
      
      ratingGroups[subjectId].push(r.rating);
      grouped[subjectId].push({
        id: r.id,
        rating: r.rating,
        review_text: r.review_text,
        created_at: r.created_at,
        user_name: r.reviewer?.full_name || null,
        user_email: r.reviewer?.email || 'Unknown',
        subject_name: '', // will be filled from subjects
        teacher_name: teacher?.full_name || null,
      });
    });

    Object.entries(ratingGroups).forEach(([subjectId, ratings]) => {
      avgMap[subjectId] = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    });

    setSubjectReviews(grouped);
    setSubjectAvgRatings(avgMap);

    // Fetch current user's reviews for this teacher
    if (user) {
      const { data: myReviewsData } = await supabase
        .from('reviews')
        .select('id, rating, review_text, subject_id')
        .eq('user_id', user.id)
        .eq('teacher_id', id);
      
      setMyReviews((myReviewsData || []) as ExistingReview[]);
    }
  };

  useEffect(() => {
    const fetchTeacherData = async () => {
      if (!id) return;

      try {
        // Fetch teacher profile
        const { data: teacherData, error: teacherError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (teacherError) throw teacherError;
        setTeacher(teacherData);

        // Fetch subjects assigned to this teacher
        const { data: subjectsData, error: subjectsError } = await supabase
          .from('subjects')
          .select(`
            *,
            syllabi (year, semester)
          `)
          .eq('teacher_id', id);

        if (subjectsError) throw subjectsError;

        // Fetch topics and progress for each subject
        const subjectsWithProgress = await Promise.all(
          (subjectsData || []).map(async (subject) => {
            const { data: topics } = await supabase
              .from('topics')
              .select('id')
              .eq('subject_id', subject.id);

            const topicIds = topics?.map(t => t.id) || [];

            const { count: completedCount } = await supabase
              .from('teacher_topic_progress')
              .select('*', { count: 'exact', head: true })
              .eq('teacher_id', id)
              .eq('is_completed', true)
              .in('topic_id', topicIds.length > 0 ? topicIds : ['00000000-0000-0000-0000-000000000000']);

            return {
              id: subject.id,
              subject_name: subject.subject_name,
              subject_code: subject.subject_code,
              credits: subject.credits || 3,
              year: subject.syllabi?.year || 'N/A',
              semester: subject.syllabi?.semester || 'N/A',
              totalTopics: topics?.length || 0,
              completedTopics: completedCount || 0,
            };
          })
        );

        setSubjects(subjectsWithProgress);
      } catch (error) {
        console.error('Error fetching teacher data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTeacherData();
  }, [id]);

  useEffect(() => {
    if (id && !loading) {
      fetchReviews();
    }
  }, [id, user, loading, teacher]);

  const getInitials = (name: string | null) => {
    if (!name) return 'T';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48 rounded-xl" />
        <div className="grid gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-serif font-bold">Teacher Not Found</h2>
        <Link to="/">
          <Button className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const totalTopics = subjects.reduce((sum, s) => sum + s.totalTopics, 0);
  const completedTopics = subjects.reduce((sum, s) => sum + s.completedTopics, 0);
  const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back Button */}
      <Link to="/">
        <Button variant="ghost" className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </Link>

      {/* Teacher Profile Card */}
      <Card className="card-elevated overflow-hidden">
        <div className="gradient-navy h-24" />
        <CardContent className="relative pt-0 pb-6">
          <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-12">
            <Avatar className="w-24 h-24 border-4 border-card shadow-lg">
              <AvatarImage src={teacher.avatar_url || ''} />
              <AvatarFallback className="bg-accent text-accent-foreground text-2xl font-serif">
                {getInitials(teacher.full_name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">
                {teacher.full_name || 'Unknown Teacher'}
              </h1>
              {teacher.designation && (
                <p className="text-muted-foreground">{teacher.designation}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {teacher.department && (
                  <Badge variant="secondary">{teacher.department}</Badge>
                )}
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  {teacher.email}
                </div>
              </div>
            </div>
          </div>

          {teacher.bio && (
            <p className="mt-6 text-muted-foreground">{teacher.bio}</p>
          )}

          {/* Overall Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t">
            <div className="text-center">
              <p className="text-3xl font-serif font-bold text-foreground">{subjects.length}</p>
              <p className="text-sm text-muted-foreground">Courses Assigned</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-serif font-bold text-foreground">{completedTopics}/{totalTopics}</p>
              <p className="text-sm text-muted-foreground">Topics Completed</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-serif font-bold text-accent">{overallProgress}%</p>
              <p className="text-sm text-muted-foreground">Overall Progress</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Courses Section */}
      <div>
        <h2 className="text-xl font-serif font-bold text-foreground mb-4">Assigned Courses</h2>
        
        {subjects.length > 0 ? (
          <div className="grid gap-4">
            {subjects.map((subject) => {
              const progress = subject.totalTopics > 0 
                ? Math.round((subject.completedTopics / subject.totalTopics) * 100) 
                : 0;
              const avgRating = subjectAvgRatings[subject.id];
              const reviews = subjectReviews[subject.id] || [];
              const myReview = myReviews.find(r => r.subject_id === subject.id);
              
              return (
                <Card key={subject.id} className="card-elevated">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-5 h-5 text-accent" />
                          <h3 className="font-serif font-semibold text-lg text-foreground">
                            {subject.subject_name}
                          </h3>
                          {subject.subject_code && (
                            <Badge variant="outline">{subject.subject_code}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {subject.year} • {subject.semester} • {subject.credits} Credits
                        </p>
                        {avgRating !== undefined && (
                          <div className="flex items-center gap-2 mt-2">
                            <StarRating value={Math.round(avgRating)} readonly size="sm" />
                            <span className="text-sm text-muted-foreground">
                              {avgRating.toFixed(1)} ({reviews.length} review{reviews.length !== 1 ? 's' : ''})
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-success" />
                          <span>{subject.completedTopics}/{subject.totalTopics} topics</span>
                        </div>
                        <div className="w-32">
                          <ProgressBar value={progress} showLabel={false} />
                          <p className="text-xs text-center text-muted-foreground mt-1">{progress}%</p>
                        </div>
                      </div>
                    </div>

                    {/* Review Form - only for non-teacher users viewing this teacher */}
                    {user && user.id !== id && (
                      <ReviewForm
                        teacherId={id!}
                        subjectId={subject.id}
                        subjectName={subject.subject_name}
                        existingReview={myReview || null}
                        onReviewSubmitted={fetchReviews}
                      />
                    )}

                    {/* Show existing reviews */}
                    {reviews.length > 0 && (
                      <div className="pt-2 border-t">
                        <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-1">
                          <Star className="w-4 h-4 text-accent" />
                          Student Reviews ({reviews.length})
                        </p>
                        <ReviewList 
                          reviews={reviews.map(r => ({ ...r, subject_name: subject.subject_name }))} 
                          showSubject={false} 
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-muted/50 rounded-xl">
            <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground">No Courses Assigned</h3>
            <p className="text-muted-foreground mt-2">
              This teacher hasn't been assigned any courses yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
