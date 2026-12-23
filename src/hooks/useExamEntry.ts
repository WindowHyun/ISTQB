import { useQuizStore } from '../store/useQuizStore';
import { gradeKeyFor } from '../utils/answerKey';

/**
 * 시험 모드로 들어간다(시작 게이트가 뜬다). 사이드바의 '시험'과 통계·오답 노트 빈 화면의 버튼이 같은 길을 쓴다.
 *
 * 이미 채점한 시험이면 새로 풀 수 있게 비운다. 응시 중(시작했고 채점 전)이면 아무것도 바꾸지 않는다 —
 * 위치·타이머를 초기화하면 응시 잠금을 우회하는 길이 된다.
 */
export function enterExamMode(): void {
  const s = useQuizStore.getState();
  const graded = Boolean(s.graded[gradeKeyFor(s.setId, 'exam')]);
  if (s.mode === 'exam' && !graded) return;
  if (graded) s.clearAnswers(s.setId, 'exam');
  s.setMode('exam');
  s.beginSession();
}
