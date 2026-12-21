import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, CheckCircle, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface Syllabus {
  id: string;
  year: string;
  semester: string;
}

interface Subject {
  id: string;
  subject_name: string;
  subject_code: string | null;
  credits: number | null;
  syllabus_id: string;
  syllabus?: Syllabus;
}

interface Topic {
  id: string;
  topic_text: string;
  order_index: number;
  subject_id: string;
}

interface TopicProgress {
  id: string;
  topic_id: string;
  teacher_id: string;
  is_completed: boolean;
  completed_at: string | null;
}

interface SubjectWithProgress extends Subject {
  topics: Topic[];
  progress: TopicProgress[];
  completedCount: number;
  totalCount: number;
}

export default function MyCourses() {
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [subjects, setSubjects] = useState<SubjectWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [updatingTopic, setUpdatingTopic] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.id && (profile.role === 'teacher' || profile.role === 'admin')) {
      fetchData();
    }
  }, [profile?.id, profile?.role]);

  const fetchData = async () => {
    if (!profile?.id) return;
    
    setLoading(true);
    try {
      // Fetch subjects assigned to this teacher
      const { data: subjectsData, error: subjectsError } = await supabase
        .from('subjects')
        .select('*, syllabus:syllabi(id, year, semester)')
        .eq('teacher_id', profile.id);

      if (subjectsError) throw subjectsError;

      if (!subjectsData || subjectsData.length === 0) {
        setSubjects([]);
        setLoading(false);
        return;
      }

      // Fetch all topics for these subjects
      const subjectIds = subjectsData.map(s => s.id);
      const { data: topicsData, error: topicsError } = await supabase
        .from('topics')
        .select('*')
        .in('subject_id', subjectIds)
        .order('order_index', { ascending: true });

      if (topicsError) throw topicsError;

      // Fetch progress for this teacher
      const { data: progressData, error: progressError } = await supabase
        .from('teacher_topic_progress')
        .select('*')
        .eq('teacher_id', profile.id);

      if (progressError) throw progressError;

      // Combine data
      const subjectsWithProgress: SubjectWithProgress[] = subjectsData.map(subject => {
        const subjectTopics = (topicsData || []).filter(t => t.subject_id === subject.id);
        const subjectProgress = (progressData || []).filter(p => 
          subjectTopics.some(t => t.id === p.topic_id)
        );
        const completedCount = subjectProgress.filter(p => p.is_completed).length;

        return {
          ...subject,
          syllabus: subject.syllabus as Syllabus,
          topics: subjectTopics,
          progress: subjectProgress,
          completedCount,
          totalCount: subjectTopics.length,
        };
      });

      setSubjects(subjectsWithProgress);
      
      // Auto-expand first subject
      if (subjectsWithProgress.length > 0) {
        setExpandedSubjects(new Set([subjectsWithProgress[0].id]));
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects(prev => {
      const next = new Set(prev);
      if (next.has(subjectId)) {
        next.delete(subjectId);
      } else {
        next.add(subjectId);
      }
      return next;
    });
  };

  const handleToggleTopic = async (topicId: string, subjectId: string, currentlyCompleted: boolean) => {
    if (!profile?.id) return;
    
    setUpdatingTopic(topicId);
    try {
      if (currentlyCompleted) {
        // Mark as incomplete - delete the progress record
        const { error } = await supabase
          .from('teacher_topic_progress')
          .delete()
          .eq('topic_id', topicId)
          .eq('teacher_id', profile.id);

        if (error) throw error;
      } else {
        // Mark as complete - insert or update
        const { error } = await supabase
          .from('teacher_topic_progress')
          .upsert({
            topic_id: topicId,
            teacher_id: profile.id,
            is_completed: true,
            completed_at: new Date().toISOString(),
          }, {
            onConflict: 'topic_id,teacher_id',
          });

        if (error) {
          // If upsert fails due to no unique constraint, try insert
          const { error: insertError } = await supabase
            .from('teacher_topic_progress')
            .insert({
              topic_id: topicId,
              teacher_id: profile.id,
              is_completed: true,
              completed_at: new Date().toISOString(),
            });
          
          if (insertError) throw insertError;
        }
      }

      // Update local state
      setSubjects(prev => prev.map(subject => {
        if (subject.id !== subjectId) return subject;

        let newProgress = [...subject.progress];
        const existingIdx = newProgress.findIndex(p => p.topic_id === topicId);

        if (currentlyCompleted) {
          newProgress = newProgress.filter(p => p.topic_id !== topicId);
        } else {
          if (existingIdx >= 0) {
            newProgress[existingIdx] = { ...newProgress[existingIdx], is_completed: true };
          } else {
            newProgress.push({
              id: crypto.randomUUID(),
              topic_id: topicId,
              teacher_id: profile.id,
              is_completed: true,
              completed_at: new Date().toISOString(),
            });
          }
        }

        const completedCount = newProgress.filter(p => p.is_completed).length;

        return {
          ...subject,
          progress: newProgress,
          completedCount,
        };
      }));

      toast({
        title: currentlyCompleted ? 'Topic Unmarked' : 'Topic Completed',
        description: currentlyCompleted ? 'Topic marked as incomplete.' : 'Great progress! Keep it up.',
      });
    } catch (error: any) {
      console.error('Error updating topic:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUpdatingTopic(null);
    }
  };

  const isTopicCompleted = (topicId: string, progress: TopicProgress[]) => {
    return progress.some(p => p.topic_id === topicId && p.is_completed);
  };

  const getOverallProgress = () => {
    const totalTopics = subjects.reduce((sum, s) => sum + s.totalCount, 0);
    const completedTopics = subjects.reduce((sum, s) => sum + s.completedCount, 0);
    return totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  };

  // Redirect if not teacher (after all hooks have run)
  if (profile && profile.role !== 'teacher' && profile.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">My Courses</h1>
          <p className="text-muted-foreground mt-2">Track your syllabus progress and mark completed topics</p>
        </div>
        
        {subjects.length > 0 && (
          <Card className="md:w-64">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Overall Progress</span>
                <span className="font-bold text-primary">{getOverallProgress()}%</span>
              </div>
              <ProgressBar value={getOverallProgress()} className="h-2" />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Subjects List */}
      {subjects.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Courses Assigned</h3>
              <p>You haven't been assigned any courses yet. Contact your administrator.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {subjects.map(subject => {
            const progressPercent = subject.totalCount > 0 
              ? Math.round((subject.completedCount / subject.totalCount) * 100) 
              : 0;
            const isExpanded = expandedSubjects.has(subject.id);

            return (
              <Card key={subject.id} className="overflow-hidden">
                <Collapsible open={isExpanded} onOpenChange={() => toggleSubject(subject.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          )}
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              {subject.subject_name}
                              {subject.subject_code && (
                                <Badge variant="outline" className="font-normal">
                                  {subject.subject_code}
                                </Badge>
                              )}
                            </CardTitle>
                            <CardDescription className="mt-1">
                              {subject.syllabus?.year} • {subject.syllabus?.semester}
                              {subject.credits && ` • ${subject.credits} Credits`}
                            </CardDescription>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <div className="text-right hidden sm:block">
                            <div className="text-sm text-muted-foreground">Progress</div>
                            <div className="font-bold text-primary">
                              {subject.completedCount}/{subject.totalCount} topics
                            </div>
                          </div>
                          <div className="w-24">
                            <ProgressBar 
                              value={progressPercent} 
                              className="h-2"
                            />
                            <div className="text-xs text-center mt-1 text-muted-foreground">
                              {progressPercent}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      {subject.topics.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground">
                          <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p>No topics added yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2 border-t pt-4">
                          {subject.topics.map((topic, index) => {
                            const completed = isTopicCompleted(topic.id, subject.progress);
                            const isUpdating = updatingTopic === topic.id;

                            return (
                              <div
                                key={topic.id}
                                className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                                  completed 
                                    ? 'bg-green-50 dark:bg-green-950/20' 
                                    : 'bg-muted/50 hover:bg-muted'
                                } ${isUpdating ? 'opacity-50' : ''}`}
                              >
                                <Checkbox
                                  checked={completed}
                                  onCheckedChange={() => handleToggleTopic(topic.id, subject.id, completed)}
                                  disabled={isUpdating}
                                  className="data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                />
                                <span className="text-sm text-muted-foreground w-6">
                                  {index + 1}.
                                </span>
                                <span className={`flex-1 ${completed ? 'line-through text-muted-foreground' : ''}`}>
                                  {topic.topic_text}
                                </span>
                                {completed && (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
