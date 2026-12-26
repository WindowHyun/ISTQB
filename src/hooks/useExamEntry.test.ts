import { beforeEach, describe, expect, it } from 'vitest';
import { useQuizStore } from '../store/useQuizStore';
import { enterExamMode } from './useExamEntry';

const get = useQuizStore.getState;

describe('enterExamMode', () => {
  beforeEach(() => useQuizStore.setState({
    mode: 'practice', setId: 'S', index: 5, elapsedSeconds: 30, graded: {}, examStarted: {},
    answers: { 'S-exam-1': ['a'], 'S-practice-1': ['b'] },
  }));

  it('다른 모드에서 부르면 시험 모드의 1번 문항부터 시작하고, 채점 전 답안은 남긴다', () => {
    enterExamMode();
    expect(get().mode).toBe('exam');
    expect(get().index).toBe(0);
    expect(get().answers['S-exam-1']).toEqual(['a']);
  });

  it.each(['practice', 'exam'] as const)('이미 채점한 시험이면 비우고 시작 게이트로 보낸다(%s에서)', (mode) => {
    useQuizStore.setState({ mode, graded: { 'S-exam': true }, examStarted: { S: true } });
    enterExamMode();
    expect(get().mode).toBe('exam');
    expect(get().answers).toEqual({ 'S-practice-1': ['b'] });
    expect(get().graded['S-exam']).toBe(false);
    expect(get().examStarted.S).toBe(false);
  });

  it('응시 중이면 위치·시간을 건드리지 않는다', () => {
    useQuizStore.setState({ mode: 'exam', examStarted: { S: true } });
    enterExamMode();
    expect(get().index).toBe(5);
    expect(get().elapsedSeconds).toBe(30);
  });
});
