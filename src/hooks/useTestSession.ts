import { useCallback, useMemo, useState } from 'react'

import type { CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'
import { buildQuestions, shuffle, type Question } from '@/helpers/testSession'

type SessionState = {
  /** Questions still to ask in the current round. */
  queue: Question[]
  /** Questions answered wrong in this round; they come back in the next one. */
  pending: Question[]
  round: number
  answerCount: number
  correctCount: number
  incorrectCount: number
  masteredIds: string[]
  /** How many times each question was answered wrong, keyed by question id. */
  wrongCounts: Record<string, number>
}

export type TestMistake = {
  question: Question
  wrongCount: number
}

export type TestSession = {
  current: Question | null
  total: number
  mastered: number
  round: number
  answerCount: number
  correctCount: number
  incorrectCount: number
  /** Questions missed at least once, most-missed first. */
  mistakes: TestMistake[]
  finished: boolean
  /**
   * True when the current question is the only one left: answering it
   * correctly ends the session.
   */
  isLastQuestion: boolean
  /** Records the answer and moves to the next question. */
  answer: (correct: boolean) => void
  restart: () => void
}

function startState(questions: Question[]): SessionState {
  return {
    queue: shuffle(questions),
    pending: [],
    round: 1,
    answerCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    masteredIds: [],
    wrongCounts: {},
  }
}

/**
 * Runs one test. A wrong answer sends the question back into a pool that is
 * reshuffled into a fresh round once the current one runs out, so the session
 * ends only when every question has been answered correctly.
 */
export function useTestSession(
  countries: CountryInfo[],
  types: QuestionType[],
): TestSession {
  const questions = useMemo(
    () => buildQuestions(countries, types),
    [countries, types],
  )

  const [state, setState] = useState<SessionState>(() => startState(questions))

  const answer = useCallback((correct: boolean) => {
    setState((current) => {
      const [asked, ...rest] = current.queue

      if (!asked) {
        return current
      }

      const pending = correct ? current.pending : [...current.pending, asked]
      const masteredIds = correct
        ? [...current.masteredIds, asked.id]
        : current.masteredIds
      const wrongCounts = correct
        ? current.wrongCounts
        : { ...current.wrongCounts, [asked.id]: (current.wrongCounts[asked.id] ?? 0) + 1 }

      // The round is over; replay whatever was missed.
      if (rest.length === 0 && pending.length > 0) {
        return {
          queue: shuffle(pending),
          pending: [],
          round: current.round + 1,
          answerCount: current.answerCount + 1,
          correctCount: current.correctCount + (correct ? 1 : 0),
          incorrectCount: current.incorrectCount + (correct ? 0 : 1),
          masteredIds,
          wrongCounts,
        }
      }

      return {
        queue: rest,
        pending,
        round: current.round,
        answerCount: current.answerCount + 1,
        correctCount: current.correctCount + (correct ? 1 : 0),
        incorrectCount: current.incorrectCount + (correct ? 0 : 1),
        masteredIds,
        wrongCounts,
      }
    })
  }, [])

  const mistakes = useMemo<TestMistake[]>(() => {
    const byId = new Map(questions.map((question) => [question.id, question] as const))

    return Object.entries(state.wrongCounts)
      .map(([id, wrongCount]) => ({ question: byId.get(id), wrongCount }))
      .filter((entry): entry is TestMistake => Boolean(entry.question))
      .sort(
        (a, b) =>
          b.wrongCount - a.wrongCount || a.question.id.localeCompare(b.question.id),
      )
  }, [questions, state.wrongCounts])

  const restart = useCallback(() => {
    setState(startState(questions))
  }, [questions])

  return {
    current: state.queue[0] ?? null,
    total: questions.length,
    mastered: state.masteredIds.length,
    round: state.round,
    answerCount: state.answerCount,
    correctCount: state.correctCount,
    incorrectCount: state.incorrectCount,
    mistakes,
    finished: state.queue.length === 0 && state.pending.length === 0,
    isLastQuestion: state.queue.length === 1 && state.pending.length === 0,
    answer,
    restart,
  }
}
