// src/app/lib/jambService.ts
// Supabase Service for JAMB CBT Exam Results and Daily Midnight Leaderboard

import { supabase } from '../../lib/supabase';

export interface SubjectBreakdownItem {
  subject: string;
  score: number;
  correct: number;
  total: number;
  timeSpentSeconds?: number;
}

export interface SaveJambResultParams {
  userId?: string | null;
  userName?: string;
  facultyCourse: string;
  totalScore: number;
  subjectScores?: Record<string, number>;
  timeSpentSeconds: number;
  isOfficialMock?: boolean;
  answersSummary?: any;
  mode?: 'full_mock' | 'custom_drill';
  course?: string;
  subjects?: string[];
  score?: number;
  totalQuestions?: number;
  correctCount?: number;
  incorrectCount?: number;
  unansweredCount?: number;
  subjectBreakdown?: SubjectBreakdownItem[];
  requireCloud?: boolean;
}

export interface DailyLeaderboardEntry {
  id?: string;
  rank: number;
  userId: string;
  user_name: string;
  faculty_course: string;
  total_score: number;
  time_spent_seconds: number;
  created_at: string;
}

export type JambLeaderboardEntry = DailyLeaderboardEntry;

/**
 * Saves a completed JAMB exam session to Supabase with local fallback.
 */
export async function saveJambResult(params: SaveJambResultParams): Promise<{ id: string | null; error: string | null }> {
  try {
    const courseName = params.facultyCourse || params.course || 'UTME Candidate';
    const totalScore = params.totalScore ?? params.score ?? 0;
    const isMock = params.isOfficialMock !== false;

    if (params.requireCloud && !params.userId) {
      return { id: null, error: 'Sign in to publish your score to the Daily Leaderboard.' };
    }

    if (params.userId && supabase) {
      const { data, error } = await supabase
        .from('jamb_exam_results')
        .insert({
          user_id: params.userId,
          mode: isMock ? 'full_mock' : 'custom_drill',
          course: courseName,
          subjects: params.subjects || Object.keys(params.subjectScores || {}),
          score: totalScore,
          time_spent_seconds: params.timeSpentSeconds,
          total_questions: params.totalQuestions || 180,
          correct_count: params.correctCount || 0,
          incorrect_count: params.incorrectCount || 0,
          unanswered_count: params.unansweredCount || 0,
          subject_breakdown: params.subjectBreakdown || params.subjectScores || {},
        })
        .select('id')
        .single();

      if (error) {
        if (params.requireCloud) {
          return { id: null, error: error.message };
        }
        console.warn('Supabase save error, storing in local session:', error.message);
      } else if (data?.id) {
        return { id: data.id, error: null };
      }
    }

    if (params.requireCloud) {
      return { id: null, error: 'Could not reach leaderboard service.' };
    }

    // LocalStorage fallback for offline testing or guest users
    const localHistory = JSON.parse(localStorage.getItem('jamb_history') || '[]');
    const newEntry = {
      id: `local-${Date.now()}`,
      created_at: new Date().toISOString(),
      course: courseName,
      score: totalScore,
      timeSpentSeconds: params.timeSpentSeconds,
    };
    localHistory.unshift(newEntry);
    localStorage.setItem('jamb_history', JSON.stringify(localHistory.slice(0, 30)));

    return { id: newEntry.id, error: null };
  } catch (err: any) {
    console.error('Unexpected error in saveJambResult:', err);
    return { id: null, error: err?.message || 'Unknown error' };
  }
}

export const saveJambExamResult = saveJambResult;

/**
 * Fetches the daily leaderboard for full 180-question UTME mock exams.
 * Returns the top ranked students for today in Nigeria (Africa/Lagos midnight reset).
 */
export async function getJambDailyLeaderboard(limit = 50): Promise<JambLeaderboardEntry[]> {
  try {
    if (supabase) {
      const { data, error } = await supabase.rpc('get_jamb_daily_leaderboard', {
        target_limit: limit,
      });

      if (!error && data && data.length > 0) {
        return data.map((row: any) => ({
          id: row.id || row.user_id,
          rank: Number(row.rank),
          userId: row.user_id,
          user_name: row.username || row.name || 'Candidate',
          faculty_course: row.course || 'Aspirant',
          total_score: Number(row.score),
          time_spent_seconds: Number(row.time_spent_seconds),
          created_at: row.created_at,
        }));
      }
    }

    return [];
  } catch (err) {
    console.error('Unexpected error fetching JAMB leaderboard:', err);
    return [];
  }
}

export const fetchJambDailyLeaderboard = getJambDailyLeaderboard;

/**
 * Fetches the current user's past JAMB exam sessions.
 */
export async function fetchUserJambHistory(userId?: string) {
  try {
    if (userId && supabase) {
      const { data, error } = await supabase
        .from('jamb_exam_results')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) return data;
    }

    return JSON.parse(localStorage.getItem('jamb_history') || '[]');
  } catch (err) {
    console.error('Unexpected error fetching user history:', err);
    return [];
  }
}
