import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { StarRating } from './StarRating';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare } from 'lucide-react';

interface ReviewFormProps {
  teacherId: string;
  subjectId: string;
  subjectName: string;
  existingReview?: {
    id: string;
    rating: number;
    review_text: string | null;
  } | null;
  onReviewSubmitted: () => void;
}

export function ReviewForm({ teacherId, subjectId, subjectName, existingReview, onReviewSubmitted }: ReviewFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [reviewText, setReviewText] = useState(existingReview?.review_text || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setReviewText(existingReview.review_text || '');
    }
  }, [existingReview?.id, existingReview?.rating, existingReview?.review_text]);

  const handleSubmit = async () => {
    if (!user) {
      toast({ title: 'Error', description: 'You must be logged in.', variant: 'destructive' });
      return;
    }
    if (rating === 0) {
      toast({ title: 'Error', description: 'Please select a rating.', variant: 'destructive' });
      return;
    }
    if (reviewText.length > 1000) {
      toast({ title: 'Error', description: 'Review must be under 1000 characters.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      if (existingReview) {
        const { error } = await supabase
          .from('reviews')
          .update({ rating, review_text: reviewText.trim() || null })
          .eq('id', existingReview.id);
        if (error) throw error;
        toast({ title: 'Review Updated', description: 'Your review has been updated.' });
      } else {
        const { error } = await supabase
          .from('reviews')
          .insert({
            user_id: user.id,
            teacher_id: teacherId,
            subject_id: subjectId,
            rating,
            review_text: reviewText.trim() || null,
          });
        if (error) throw error;
        toast({ title: 'Review Submitted', description: 'Thank you for your feedback!' });
      }
      onReviewSubmitted();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-dashed">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-accent" />
          {existingReview ? 'Update Your Review' : 'Rate This Course'}: {subjectName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Your Rating</p>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <Textarea
          placeholder="Write your review (optional)..."
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={3}
          maxLength={1000}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{reviewText.length}/1000</span>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={submitting || rating === 0}
          >
            {submitting ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
