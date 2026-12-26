# Privacy

yall is a small, independent app by John Corser. This page says what it keeps and why. Last updated
December 26, 2026.

## Hosts (people who create events)

- **Account**: your email address, a display name and a password, held by Amazon Cognito in the
  United States. They exist so your events are yours and no one else's.
- **Events**: what you type into an event: title, times, place, address, a video call link, details,
  the look you pick, and a banner if you ask the muse to draw one. Stored in Amazon DynamoDB (and
  Amazon S3 for banners) under your account.
- **The muse**: when you tap "Write the details" or "Draw a banner", the event's title, time, place,
  your notes and the vibe you picked are sent to a language model (Anthropic Claude, via Amazon
  Bedrock) or an image model (Google Gemini) to produce the text or picture. Nothing else is sent,
  nothing is stored by yall beyond the result you keep, and neither call includes your name or email.
- **Deleting**: deleting an event deletes it and every reply to it. Deleting your account removes
  your events, replies and sign-in; ask at the support address below and it happens within a week.

## Guests (people who open an invite link)

- **No account.** Opening a link creates nothing. Replying stores what you type: your name, your
  answer, how many you're bringing and their names if you give them, and a note to the host. The
  host sees all of it; other guests see only first names of who's going, and only if the host turned
  that on.
- **A device token**: the page keeps a random secret on your device so you can change your reply
  later. The server stores only a hash of it, tied to that one event. No cookies, no cross-site
  tracking.
- **Calendar**: "Add to calendar" hands your device a calendar file; nothing is sent back.

## Everyone

- **No analytics, no advertising, no tracking SDKs, no sale or sharing of data.**
- **Server logs**: Amplify Hosting keeps standard request logs (IP address, user agent, path) for a
  short time to operate the service.
- **Where**: AWS us-west-2 (Oregon). The muse's model calls go to Amazon Bedrock in the same region
  and to Google's Gemini API.
- **Children**: yall is not directed at children under 13.

## Contact

john@johncorser.com, or https://github.com/johnpc/yall/issues.
