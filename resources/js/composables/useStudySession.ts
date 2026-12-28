import { computed, reactive, ref } from 'vue';
import { useLearningRewards } from '@/composables/useLearningRewards';
import { postJson } from '@/lib/api';
import type {
    AnswerResult,
    PlayerQuestion,
    StudyInfo,
    StudyProgress,
    StudySupport,
    XpLevelReward,
} from '@/types';

type Session =
    | { context: 'review'; lessonId?: never; study?: never; resume?: never }
    | {
          context: 'lesson';
          lessonId: number;
          study?: StudyInfo;
          resume?: StudyProgress;
      };

export function studyError(error: unknown) {
    return error instanceof Error &&
        !(error instanceof TypeError) &&
        !error.message.startsWith('Request failed:')
        ? error.message
        : '通信できませんでした。接続を確認して、もう一度お試しください。';
}

export function useStudySession<T extends PlayerQuestion>(
    questions: () => T[],
    session: Session,
) {
    const { study, context, lessonId } = session;
    const initial = study ?? session.resume;
    const supportUsed = ref(study?.support_used ?? false);
    const answered = reactive(new Set(initial?.answered_ids));
    const firstUnanswered = () =>
        questions().findIndex((q) => !answered.has(q.id));
    const index = ref(Math.max(0, firstUnanswered()));
    const current = computed(() => questions()[index.value]);
    const progress = computed(() =>
        questions().length ? (answered.size / questions().length) * 100 : 0,
    );
    const allAnswered = computed(() => firstUnanswered() === -1);
    const checking = ref(false);
    const loadingSupport = ref(false);
    const support = ref<StudySupport | null>(null);
    const result = ref<AnswerResult | null>(null);
    const errorMessage = ref<string | null>(null);
    const correctCount = ref(initial?.correct_count ?? 0);
    const rewards = useLearningRewards();
    rewards.earnedXp.value = initial?.earned_xp ?? 0;
    const levelUps = ref<XpLevelReward[]>([]);

    function collectLevels(levels: XpLevelReward[]) {
        for (const level of levels) {
            if (!levelUps.value.some((item) => item.level === level.level)) {
                levelUps.value.push(level);
            }
        }
    }

    // 応答が届かなくても採点・手助けの記録は済んでいる可能性がある。
    // この画面からの再送を止め、最新の状態を GET してから続ける。
    const needsRefresh = ref(false);
    const busy = computed(
        () => checking.value || loadingSupport.value || needsRefresh.value,
    );
    async function check(answer: string) {
        const question = current.value;

        if (
            !question ||
            busy.value ||
            result.value ||
            !answer ||
            allAnswered.value
        ) {
            return;
        }

        if (answer.length > 100) {
            errorMessage.value = '解答を100文字以内で入力してください。';

            return;
        }

        rewards.unlock();
        checking.value = true;
        errorMessage.value = null;

        try {
            const response = await postJson<AnswerResult>('/answers', {
                question_id: question.id,
                answer,
                context,
                ...(study
                    ? {
                          learning_module_id: lessonId,
                          study_run_id: study.run_id,
                      }
                    : { lesson_id: lessonId ?? null }),
            });
            result.value = response;
            answered.add(question.id);

            if (response.correct) {
                correctCount.value++;
            }

            collectLevels(response.level_ups);
            rewards.answer(response);
        } catch (error) {
            if (!result.value) {
                needsRefresh.value = true;
                errorMessage.value =
                    context === 'review'
                        ? '採点結果を確認できません。通信を確認し、復習一覧を読み直してください。誤答は再び出題されます。'
                        : '採点結果を確認できません。通信を確認し、保存済みの進み具合を読み直してください。';
            } else {
                errorMessage.value = studyError(error);
            }
        } finally {
            checking.value = false;
        }
    }

    async function showSupport() {
        if (
            !study ||
            !current.value ||
            busy.value ||
            result.value ||
            support.value
        ) {
            return;
        }

        loadingSupport.value = true;
        errorMessage.value = null;

        try {
            support.value = await postJson<StudySupport>(
                `/study/${study.slug}/support`,
                { question_id: current.value.id, study_run_id: study.run_id },
            );
            supportUsed.value = true;
        } catch {
            needsRefresh.value = true;
            errorMessage.value =
                '手助けの利用状況を確認できません。通信を確認し、学習記録を読み直してください。';
        } finally {
            loadingSupport.value = false;
        }
    }

    function next() {
        if (!result.value || allAnswered.value) {
            return;
        }

        index.value = firstUnanswered();
        support.value = null;
        result.value = null;
        errorMessage.value = null;
        window.scrollTo(0, 0);
    }

    return {
        index,
        current,
        progress,
        allAnswered,
        result,
        checking,
        loadingSupport,
        support,
        supportUsed,
        errorMessage,
        needsRefresh,
        correctCount,
        rewards,
        levelUps,
        collectLevels,
        check,
        next,
        showSupport,
    };
}
