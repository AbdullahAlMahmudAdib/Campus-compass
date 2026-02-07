import { StarRating } from './StarRating';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';

interface Review {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  user_name: string | null;
  user_email: string;
  subject_name: string;
  teacher_name: string | null;
}

interface ReviewListProps {
  reviews: Review[];
  showTeacher?: boolean;
  showSubject?: boolean;
}

export function ReviewList({ reviews, showTeacher = false, showSubject = true }: ReviewListProps) {
  if (reviews.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-6">No reviews yet.</p>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <Card key={review.id} className="card-elevated">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="text-xs bg-accent/20 text-accent-foreground">
                  {(review.user_name || review.user_email)?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-sm font-medium text-foreground truncate">
                    {review.user_name || review.user_email}
                  </p>
                  <StarRating value={review.rating} readonly size="sm" />
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  {showSubject && <span>{review.subject_name}</span>}
                  {showTeacher && showSubject && <span>•</span>}
                  {showTeacher && <span>{review.teacher_name || 'Unknown'}</span>}
                  <span>•</span>
                  <span>{new Date(review.created_at).toLocaleDateString()}</span>
                </div>
                {review.review_text && (
                  <p className="text-sm text-muted-foreground mt-2">{review.review_text}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
