import { HelpCircle } from 'lucide-react';
import type { WorkType } from '../types/task';
import {
  AnimatedFileIcon,
  AnimatedGradCapIcon,
  AnimatedMessageIcon,
  AnimatedPenIcon,
  AnimatedTimerIcon,
} from './AnimatedIcons';

interface WorkTypeIconProps {
  type: WorkType;
  className?: string;
  animated?: boolean;
}

export function getWorkTypeStyle(type: WorkType): { bg: string; text: string } {
  switch (type) {
    case 'handwritten':
      return { bg: 'var(--wt-handwritten-bg)', text: 'var(--wt-handwritten-text)' };
    case 'computer_file':
      return { bg: 'var(--wt-computer-bg)', text: 'var(--wt-computer-text)' };
    case 'forum_post':
      return { bg: 'var(--wt-forum-bg)', text: 'var(--wt-forum-text)' };
    case 'timed_quiz':
      return { bg: 'var(--wt-quiz-bg)', text: 'var(--wt-quiz-text)' };
    case 'campus_exam':
      return { bg: 'var(--wt-exam-bg)', text: 'var(--wt-exam-text)' };
    case 'untyped':
    default:
      return { bg: 'var(--wt-untyped-bg)', text: 'var(--wt-untyped-text)' };
  }
}

const COURSE_COLORS = [
  '#6366F1', // Indigo
  '#EC4899', // Pink
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#0EA5E9', // Sky
  '#8B5CF6', // Violet
  '#F97316', // Orange
  '#14B8A6', // Teal
];

export function getCourseColor(course: string): string {
  let hash = 0;
  for (let i = 0; i < course.length; i++) {
    hash = (hash * 31 + course.charCodeAt(i)) | 0;
  }
  return COURSE_COLORS[Math.abs(hash) % COURSE_COLORS.length];
}

export function WorkTypeIcon({
  type,
  className = 'w-4 h-4',
  animated = false,
}: WorkTypeIconProps) {
  switch (type) {
    case 'handwritten':
      return <AnimatedPenIcon className={className} loop={animated} />;
    case 'computer_file':
      return <AnimatedFileIcon className={className} loop={animated} />;
    case 'forum_post':
      return <AnimatedMessageIcon className={className} loop={animated} />;
    case 'timed_quiz':
      return <AnimatedTimerIcon className={className} loop={animated} />;
    case 'campus_exam':
      return <AnimatedGradCapIcon className={className} loop={animated} />;
    case 'untyped':
    default:
      return (
        <HelpCircle
          className={`${className} ${animated ? 'animate-badge-bounce' : ''}`.trim()}
        />
      );
  }
}
