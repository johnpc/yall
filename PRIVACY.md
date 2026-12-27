# Privacy

yall is a small, independent app by John Corser. This page says what it keeps and why. Last updated
December 26, 2026.

## Hosts (people who create events)

- **Account**: your email address, a display name and a password, held by Amazon Cognito in the
  United States. They exist so your events are yours and no one else's.
- **Sign in with Apple**: if you use it, Apple shares your name (the first time only) and an email
  address, which can be a private relay address if you choose to hide yours. There is no password to
  keep. yall also keeps a token from Apple, used only to remove yall from your Apple Account when you
  delete your account. On the website, the sign-in page loads Apple's sign-in script.
- **Events**: what you type into an event: title, times, place, address, a video call link, details,
  the look you pick, a banner if you ask the muse to draw one, and afterwards a note and a link for
  your guests. Stored in Amazon DynamoDB (and Amazon S3 for banners) under your account.
- **Guest list**: the names and phone numbers you add to an event's guest list, typed or picked from
  your contacts, stored with the event under your account and deleted with it. Picking uses the
  system's contact picker, so yall never reads your address book and asks for no Contacts
  permission: it receives only the name and first number of each person you tap. yall never sends
  texts: "Text", "Nudge" and "Remind" open your own Messages app with the message filled in, and
  only you decide whether to send it. "Text invites" hands your guests' numbers and messages to a
  shortcut you add to Apple's Shortcuts app, which sends them from your own phone. yall remembers
  when you texted each guest, so you don't text them twice.
- **Notifications**: if you turn them on in the iOS app, yall keeps your iPhone's push address and
  sends each reply (the guest's name, answer and note, and the event's name) to it through Amazon SNS
  and Apple. Signing out, deleting your account or turning notifications off ends that.
- **The muse**: when you tap "Write the details" or "Draw a banner", the event's title, time, place,
  your notes and the vibe you picked are sent to a language model (Anthropic Claude, via Amazon
  Bedrock) or an image model (Google Gemini) to produce the text or picture. Nothing else is sent,
  nothing is stored by yall beyond the result you keep, and neither call includes your name or email.
- **Connected apps**: if you connect Claude, it can read your events and the replies to them, guests'
  names and notes included, and create, change and cancel events, until you disconnect it in Settings.
  What it reads is then covered by Anthropic's privacy policy. yall stores only hashes of its keys.
- **Deleting**: deleting an event deletes it and every reply to it. Settings → Delete account removes
  every event, every reply to them, your guest lists, your banners, connected apps, the Apple link
  if you used one, and your sign-in, at once, on the server.

## Guests (people who open an invite link)

- **No account.** Opening a link creates nothing. Replying stores what you type: your name, your
  answer, how many you're bringing and their names if you give them, and a note to the host. The
  host sees all of it; other guests see the names of everyone who's going or might, the people they're
  bringing included, and only if the host left that on. They also see the names on the host's guest list who
  haven't answered yet. They never see phone numbers, notes, or who can't make it. If the host put you on their guest list, your name and phone number came from them, and
  a reply through your personal link is matched to that entry.
- **Remembering you**: so you type your name once and can change a reply later, your browser keeps
  the name you last replied with and a random secret, in two cookies only yall can read, for up to
  400 days after your last visit. The App Clip keeps the same two things on your phone. The server
  stores only a hash of the secret, separately for each event, so your replies to different hosts
  can't be linked. No cross-site tracking. Clearing the site's data forgets you.
- **Calendar**: "Add to calendar" hands your device a calendar file; nothing is sent back.

## Everyone

- **No analytics, no advertising, no tracking SDKs, no sale or sharing of data.**
- **Server logs**: Amplify Hosting keeps standard request logs (IP address, user agent, path) for a
  short time to operate the service.
- **Rate limits**: to keep the service up, the server counts requests to its sign-in-for-apps
  endpoints by network address for a minute, and muse requests by account for a day. The counts
  hold no other detail and expire on their own.
- **Where**: AWS us-west-2 (Oregon). The muse's model calls go to Amazon Bedrock in the same region
  and to Google's Gemini API.
- **Children**: yall is not directed at children under 13.

## Contact

john@johncorser.com, or https://github.com/johnpc/yall/issues.
