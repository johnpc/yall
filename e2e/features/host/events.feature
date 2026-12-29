Feature: Hosting an event
  Hosts create an event, share the link and watch replies arrive.

  Scenario: A new host creates their first event
    Given a new host signs up as "June Park"
    When they create "Dumpling night" at "Our kitchen" with the "Porch" look
    Then the event page shows "Dumpling night" and "No replies yet"
    And the invite link opens "Dumpling night" hosted by "June Park"

  Scenario: An event people can join from afar
    Given a new host signs up as "June Park"
    When they create "Trivia night" at "Our living room" with the "Campfire" look and the call link "https://meet.jpc.io/trivia"
    Then the invite link opens "Trivia night" hosted by "June Park"
    And the invite offers "Join at meet.jpc.io/trivia"

  Scenario: The muse writes the details and draws the banner
    Given a new host signs up as "June Park"
    When they pick the "Hype" vibe and let the muse write the details and draw a banner
    Then they were told Claude and Gemini would see it
    When they create the event
    Then the invite opens with the banner and the muse’s details

  Scenario: A host deletes their account
    Given a new host signs up as "June Park"
    And they create "Last supper" at "Our place" with the "Supper" look
    When they delete their account
    Then the invite link is dead

  Scenario: The guest list knows who still owes an answer
    Given a new host signs up as "June Park"
    And they create "Trivia night" at "Our living room" with the "Campfire" look
    When they add "Sam Lee" at "989-555-0100" to the guest list
    And they add "Dee Park" at "989-555-0101" to the guest list
    Then the guest list shows "Sam Lee" as "No reply yet"
    And they can nudge 2 and remind 0
    When "Sam Lee" opens their personal link and says Going
    Then the guest list shows "Sam Lee" as "Going"
    And they can nudge 1 and remind 1

  Scenario: A computer has room for the guest list and more actions
    Given a new host signs up as "June Park"
    And they create "Trivia night" at "Our living room" with the "Campfire" look
    And they add "Sam Lee" at "989-555-0100" to the guest list
    Then the guest list and more actions start folded on the phone
    When they open the event on a computer
    Then the guest list and more actions start open

  Scenario: A friend who answers for someone on the list answers for them
    Given a new host signs up as "June Park"
    And they create "Trivia night" at "Our living room" with the "Campfire" look
    When they add "Sam Lee" at "989-555-0100" to the guest list
    And they add "Dee Park" at "989-555-0101" to the guest list
    And "Ana Ruiz" replies "going" and brings "Dee 🎉"
    Then the guest list shows "Dee Park" as "Going"
    And the guest list says "Ana Ruiz" replied for "Dee Park"
    And they can nudge 1 and remind 1

  Scenario: A host answers for a guest who told them in person
    Given a new host signs up as "June Park"
    And they create "Trivia night" at "Our living room" with the "Campfire" look
    When they add "Sam Lee" at "989-555-0100" to the guest list
    And they add "Dee Park" at "989-555-0101" to the guest list
    And they mark "Dee Park" as "Maybe"
    Then the guest list shows "Dee Park" as "Maybe"
    And they can nudge 1 and remind 1
    When "Dee Park" opens their personal link and says Going
    Then the guest list shows "Dee Park" as "Going"

  Scenario: A reload never loses an event made a moment ago
    Given a new host signs up as "June Park"
    And they create "Pop-up picnic" at "The park" with the "Porch" look
    When they reload the page
    Then the event page shows "Pop-up picnic" and "No replies yet"

  Scenario: Everyone gets their own text from one tap, and yall remembers
    Given a new host signs up as "June Park"
    And they create "Trivia night" at "Our living room" with the "Campfire" look
    And they add "Sam Lee" at "989-555-0100" to the guest list
    And they add "Dee Park" at "989-555-0101" to the guest list
    When they open the event on their iPhone
    Then one tap texts "Sam Lee, Dee Park" their own links
    When the shortcut has sent them all
    Then "Sam Lee" and "Dee Park" are marked as texted, even after a reload
    When they add "Cy Osei" at "989-555-0102" to the guest list
    Then one tap texts "Cy Osei" their own links

  Scenario: The next one takes the details and the guest list along
    Given a new host signs up as "June Park"
    And they create "Book club" at "Our place" with the "Supper" look
    And they add "Sam Lee" at "989-555-0100" to the guest list
    When they make the next one
    Then the event page shows "Book club" and "No replies yet"
    And the guest list shows "Sam Lee" as "No reply yet"
    And the new invite is its own link, four weeks after the first

  Scenario: Replies arrive on their own
    Given a new host signs up as "June Park"
    And they create "Lake day" at "Independence Lake" with the "Splash" look
    When a guest named "Ana Ruiz" replies "going" with a party of 3
    Then the host sees "Ana Ruiz" without reloading

  Scenario: The activity feed shows each reply as it came in
    Given a new host signs up as "June Park"
    And they create "Lake day" at "Independence Lake" with the "Splash" look
    When a guest named "Ana Ruiz" replies "going" with a party of 3
    And "Cy Park" replies "maybe" on their own
    And they open the activity feed
    Then under "Today" it says "Cy Park might come", then "Ana Ruiz is going, party of 3"
    When a guest named "Ana Ruiz" replies "no" with a party of 1
    Then under "Today" it says "Ana Ruiz updated their reply: can’t make it", then "Cy Park might come"
    When they tap "Cy Park might come" in the feed
    Then they are on the event page of "Lake day"

  Scenario: One host can't see another's events
    Given a host is throwing "Secret party" at "Somewhere"
    And a new host signs up as "Nosy Ned"
    Then their events don't include "Secret party"

  Scenario: An event that has ended is kept apart and stops being shared
    Given a new host signs up as "June Park"
    And they create "Porch hang" at "Our place" with the "Porch" look
    When the event ends
    Then their events list "Porch hang" under "Past"
    And the event page says it's over and offers no invite
    When they leave "Thanks for coming!" and a link to "photos.example/nye" for after the party
    Then the invite shows "Thanks for coming!" with a link "Open photos.example" to "https://photos.example/nye"

  Scenario: A host signs in with Apple
    When a host continues with Apple
    And they create "Pie night" at "Our kitchen" with the "Supper" look
    Then the invite link opens "Pie night" hosted by "June Appleseed"

  Scenario: Claude makes an event for a host
    Given a new host signs up as "June Park"
    When Claude asks to connect and the host allows it
    And Claude creates "Dumpling night" at "Our kitchen"
    Then the invite link opens "Dumpling night" hosted by "June Park"
    And their events list "Dumpling night" under "Coming up"
    When the host disconnects Claude in Settings
    Then Claude can no longer reach their events

  Scenario: An app that hammers the token endpoint is told to slow down
    When someone asks for tokens again and again
    Then they are told to slow down within a minute's worth of tries, and never before
