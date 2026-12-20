import { request } from './account';

let pending = Promise.resolve();

export function observeLearning(messageId: string, cardIndex = -1, answer = '', question = '') {
  pending = pending.then(async () => {
    const result = await request('learning-profile/observe', {
      message_id: messageId, card_index: cardIndex, answer, question,
    });
    if (result.updated) window.dispatchEvent(new Event('learning-profile-updated'));
  }).catch(() => {
    // Learning personalization must not interrupt the current exercise.
  });
}
