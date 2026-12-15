import type { SFormData, Question, CheckListItem, AnswerItem } from '../types/sform.types';
interface HandlersOptions {
    formData: SFormData | null;
    checkList: CheckListItem[];
    onUpdate: (nextFormData: SFormData, nextCheckList: CheckListItem[]) => void;
}
export declare function useSFormHandlers({ formData, checkList, onUpdate, }: HandlersOptions): {
    handleOnChange: (question: Question, value: unknown, answerItem?: AnswerItem) => void;
};
export {};
//# sourceMappingURL=useSFormHandlers.d.ts.map