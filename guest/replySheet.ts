import { isRsvpStatus, type RsvpStatus } from '../shared/invite';
import { setUpCompanions } from './companions';
import { celebrate } from './confetti';
import { CLOSES_INVITE, MESSAGES, sendReply } from './replies';
import { choices, find, readReply, showReply } from './replyFields';

const HEADINGS: Record<RsvpStatus, string> = {
  going: 'You’re going',
  maybe: 'You might make it',
  no: 'You can’t make it',
};

/**
 * Wires the Going / Maybe / Can't go buttons to the short form behind them.
 * A reply waits for `ready`: by then the page knows whether it has met this guest before.
 * `onChange` runs after any answer from the server that changes what the page should show.
 */
export function setUpReplies(slug: string, ready: Promise<void>, onChange: () => void): void {
  const sheet = find<HTMLDialogElement>('#sheet');
  const form = find<HTMLFormElement>('#reply-form');
  const send = find<HTMLButtonElement>('#send');
  const error = find('#reply-error');
  let status: RsvpStatus = 'going';

  const open = (choice: HTMLButtonElement) => {
    if (!isRsvpStatus(choice.dataset.status)) return;
    status = choice.dataset.status;
    find('#sheet-title').textContent = HEADINGS[status];
    find<HTMLElement>('#party').hidden = status === 'no';
    error.textContent = '';
    sheet.showModal();
  };

  const sending = (busy: boolean) => {
    send.disabled = busy;
    send.textContent = busy ? 'Sending…' : 'Send reply';
    send.setAttribute('aria-busy', String(busy));
  };

  const submit = async () => {
    const reply = readReply(form, status);
    sending(true);
    await ready;
    const problem = await sendReply(slug, reply);
    sending(false);
    error.textContent = problem ? (MESSAGES[problem] ?? '') : '';
    if (problem) {
      // The page is out of date: let the live answer close it behind the message.
      if (CLOSES_INVITE.has(problem)) onChange();
      return;
    }
    showReply(reply);
    sheet.close();
    if (reply.status === 'going') celebrate();
    onChange();
  };

  setUpCompanions();
  for (const choice of choices()) choice.addEventListener('click', () => open(choice));
  find('#close-sheet').addEventListener('click', () => sheet.close());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void submit();
  });
}
