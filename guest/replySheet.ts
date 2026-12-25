import { isRsvpStatus, type RsvpStatus } from '../shared/invite';
import { celebrate } from './confetti';
import { sendReply } from './replies';
import { choices, find, readReply, showReply } from './replyFields';

const HEADINGS: Record<RsvpStatus, string> = {
  going: 'You’re going',
  maybe: 'You might make it',
  no: 'You can’t make it',
};

/** Wires the Going / Maybe / Can't go buttons to the short form behind them. */
export function setUpReplies(slug: string, token: string, onSent: () => void): void {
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

  const submit = async () => {
    const reply = readReply(form, status);
    send.disabled = true;
    const problem = await sendReply(slug, token, reply);
    send.disabled = false;
    error.textContent = problem;
    if (problem) return;
    showReply(reply);
    sheet.close();
    if (reply.status === 'going') celebrate();
    onSent();
  };

  for (const choice of choices()) choice.addEventListener('click', () => open(choice));
  find('#close-sheet').addEventListener('click', () => sheet.close());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void submit();
  });
}
