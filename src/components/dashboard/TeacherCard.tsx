import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, GraduationCap } from 'lucide-react';

interface TeacherCardProps {
  teacher: {
    id: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    department: string | null;
    designation: string | null;
  };
  subjectCount: number;
}

export const TeacherCard = ({ teacher, subjectCount }: TeacherCardProps) => {
  const getInitials = (name: string | null) => {
    if (!name) return 'T';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <Link to={`/teacher/${teacher.id}`}>
      <Card className="card-elevated group cursor-pointer hover:border-accent/50 transition-all duration-300">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <Avatar className="w-16 h-16 border-2 border-accent group-hover:border-accent/80 transition-colors">
              <AvatarImage src={teacher.avatar_url || ''} />
              <AvatarFallback className="bg-primary text-primary-foreground text-lg font-serif">
                {getInitials(teacher.full_name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <h3 className="font-serif text-lg font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {teacher.full_name || 'Unknown Teacher'}
              </h3>
              
              {teacher.designation && (
                <p className="text-sm text-muted-foreground mt-1">
                  {teacher.designation}
                </p>
              )}
              
              {teacher.department && (
                <Badge variant="secondary" className="mt-2">
                  <GraduationCap className="w-3 h-3 mr-1" />
                  {teacher.department}
                </Badge>
              )}
              
              <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
                <BookOpen className="w-4 h-4 text-accent" />
                <span>{subjectCount} Course{subjectCount !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
