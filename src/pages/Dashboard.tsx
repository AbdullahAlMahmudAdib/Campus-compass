import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { TeacherCard } from '@/components/dashboard/TeacherCard';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, BookOpen, GraduationCap, CheckCircle } from 'lucide-react';
import { getFacultyForDepartment, getDepartmentsInFaculty } from '@/lib/departmentFacultyMapping';

interface Teacher {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  department: string | null;
  designation: string | null;
  faculty: string | null;
}

interface TeacherWithSubjects extends Teacher {
  subjectCount: number;
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [teachers, setTeachers] = useState<TeacherWithSubjects[]>([]);
  const [stats, setStats] = useState({
    totalTeachers: 0,
    totalSubjects: 0,
    totalStudents: 0,
    completedTopics: 0,
  });
  const [loading, setLoading] = useState(true);

  // Determine user's access level
  const getUserAccessLevel = () => {
    if (!profile) return { level: 'none', department: null, faculty: null };
    
    const userFaculty = profile.faculty || getFacultyForDepartment(profile.department);
    
    if (profile.role === 'admin') {
      // Check if super admin (approved by admin@just.edu.bd)
      if (profile.is_super_admin || profile.email === 'admin@just.edu.bd') {
        return { level: 'super_admin', department: profile.department, faculty: userFaculty };
      }
      // Faculty-level admin (approved by another admin)
      return { level: 'faculty_admin', department: profile.department, faculty: userFaculty };
    }
    
    if (profile.role === 'teacher') {
      return { level: 'teacher', department: profile.department, faculty: userFaculty };
    }
    
    // Normal users see their own department
    return { level: 'normal', department: profile.department, faculty: userFaculty };
  };

  const filterTeachersByAccess = (allTeachers: Teacher[], accessLevel: ReturnType<typeof getUserAccessLevel>) => {
    switch (accessLevel.level) {
      case 'super_admin':
        // Super admin sees all teachers
        return allTeachers;
      
      case 'faculty_admin':
        // Faculty admin sees all teachers in their faculty
        if (!accessLevel.faculty) return allTeachers;
        const facultyDepartments = getDepartmentsInFaculty(accessLevel.faculty);
        return allTeachers.filter(teacher => 
          teacher.department && facultyDepartments.includes(teacher.department)
        );
      
      case 'teacher':
      case 'normal':
        // Teachers and normal users see only their department
        if (!accessLevel.department) return [];
        return allTeachers.filter(teacher => 
          teacher.department === accessLevel.department
        );
      
      default:
        return [];
    }
  };

  const getSectionTitle = () => {
    const access = getUserAccessLevel();
    switch (access.level) {
      case 'super_admin':
        return 'All Faculty Members';
      case 'faculty_admin':
        return `Faculty Members - ${access.faculty || 'Your Faculty'}`;
      case 'teacher':
      case 'normal':
        return `Department Members - ${access.department || 'Your Department'}`;
      default:
        return 'Faculty Members';
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const accessLevel = getUserAccessLevel();

        // Fetch all teachers first
        const { data: teachersData, error: teachersError } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'teacher');

        if (teachersError) throw teachersError;

        // Filter teachers based on access level
        const filteredTeachers = filterTeachersByAccess(teachersData || [], accessLevel);

        // Fetch subject counts per teacher
        const { data: subjectsData, error: subjectsError } = await supabase
          .from('subjects')
          .select('teacher_id');

        if (subjectsError) throw subjectsError;

        // Count subjects per teacher
        const subjectCounts: { [key: string]: number } = {};
        subjectsData?.forEach((subject) => {
          if (subject.teacher_id) {
            subjectCounts[subject.teacher_id] = (subjectCounts[subject.teacher_id] || 0) + 1;
          }
        });

        const teachersWithSubjects: TeacherWithSubjects[] = filteredTeachers.map((teacher) => ({
          ...teacher,
          faculty: teacher.faculty || getFacultyForDepartment(teacher.department),
          subjectCount: subjectCounts[teacher.id] || 0,
        }));

        setTeachers(teachersWithSubjects);

        // Fetch stats (scoped to visible teachers for relevant counts)
        const visibleTeacherIds = filteredTeachers.map(t => t.id);
        
        const { count: studentsCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'normal');

        const { count: subjectsCount } = await supabase
          .from('subjects')
          .select('*', { count: 'exact', head: true });

        const { count: completedCount } = await supabase
          .from('teacher_topic_progress')
          .select('*', { count: 'exact', head: true })
          .eq('is_completed', true);

        setStats({
          totalTeachers: filteredTeachers.length,
          totalSubjects: subjectsCount || 0,
          totalStudents: studentsCount || 0,
          completedTopics: completedCount || 0,
        });
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (profile) {
      fetchData();
    }
  }, [profile]);

  const accessLevel = getUserAccessLevel();

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Section */}
      <div className="gradient-navy rounded-2xl p-8 text-primary-foreground">
        <h1 className="text-3xl md:text-4xl font-serif font-bold">
          Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}!
        </h1>
        <p className="mt-2 text-primary-foreground/80 max-w-2xl">
          {accessLevel.level === 'super_admin'
            ? 'You have full access to all faculties and departments across the university.'
            : accessLevel.level === 'faculty_admin'
            ? `You can view all teachers within ${accessLevel.faculty || 'your faculty'}.`
            : accessLevel.level === 'teacher'
            ? `View and manage teachers in ${accessLevel.department || 'your department'}.`
            : 'Explore faculty members and their courses.'}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Visible Teachers"
          value={loading ? '-' : stats.totalTeachers}
          icon={Users}
          description={accessLevel.level === 'super_admin' ? 'All faculty members' : 'In your scope'}
        />
        <StatsCard
          title="Total Courses"
          value={loading ? '-' : stats.totalSubjects}
          icon={BookOpen}
          description="Across all semesters"
        />
        <StatsCard
          title="Students"
          value={loading ? '-' : stats.totalStudents}
          icon={GraduationCap}
          description="Registered learners"
        />
        <StatsCard
          title="Topics Completed"
          value={loading ? '-' : stats.completedTopics}
          icon={CheckCircle}
          description="By all teachers"
        />
      </div>

      {/* Teachers Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-serif font-bold text-foreground">{getSectionTitle()}</h2>
            <p className="text-muted-foreground">Click on a teacher to view their courses and progress</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : teachers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.map((teacher) => (
              <TeacherCard
                key={teacher.id}
                teacher={teacher}
                subjectCount={teacher.subjectCount}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-muted/50 rounded-xl">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground">No Teachers Found</h3>
            <p className="text-muted-foreground mt-2">
              {accessLevel.level === 'teacher' || accessLevel.level === 'normal'
                ? `No teachers found in ${accessLevel.department || 'your department'}.`
                : accessLevel.level === 'faculty_admin'
                ? `No teachers found in ${accessLevel.faculty || 'your faculty'}.`
                : 'Teachers will appear here once they register with a @just.edu.bd email.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
