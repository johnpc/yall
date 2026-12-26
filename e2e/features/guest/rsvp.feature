Feature: Replying to an invite
  Guests open a link from a text message and reply without an account.

  Background:
    Given a host is throwing "Porch hang" at "Our place"

  Scenario: A guest says they're going
    When a guest opens the invite
    Then they see "Porch hang" and "Our place"
    When they reply "Going" as "Rae Kim" with a party of 2
    Then the invite says "You’re going. See you there!"
    And the guest list shows "2 going" with "Rae"

  Scenario: A guest changes their mind
    When a guest opens the invite
    And they reply "Going" as "Rae Kim" with a party of 2
    And they come back later
    Then the invite says "You’re going. See you there!"
    When they change their reply to "Can’t go"
    Then the invite says "You can’t go. Change it any time."
    And the guest list is empty

  Scenario: A guest never types their name twice
    When a guest opens the invite
    And they reply "Going" as "Rae Kim" with a party of 1
    And their browser clears the page's storage
    And another host invites them to "Lake day"
    Then replying "Maybe" needs no typing, and says "You’re a maybe. Change it any time."
    And the reply is from "Rae Kim"

  Scenario: A friend they're bringing replies too
    When a guest opens the invite
    And they reply "Going" as "Rae Kim" bringing "Sam Lee"
    Then the guest list shows "2 going" with "Rae and Sam"
    When "Sam Lee" replies "no" on their own
    And they come back later
    Then the guest list shows "1 going" with "Rae"

  Scenario: A guest sees everyone who's coming
    Given the host puts "Sam Lee" on the guest list
    And "Ana Ruiz" replies "going" on their own
    And "Cy Park" replies "maybe" on their own
    And "Dee Lin" replies "no" on their own
    When a guest opens the invite
    And they look at the full guest list
    Then it names "Ana Ruiz" and "Cy Park" but not "Dee Lin"
    And it says "Sam Lee" is invited, without their number or key

  Scenario: A guest saves the date with reminders
    When a guest opens the invite
    Then the calendar file has "SUMMARY:Porch hang" and reminders "-P1D" and "-PT2H"

  Scenario: The link has a rich preview for iMessage
    When a guest opens the invite
    Then the link preview is titled "Porch hang" with a 1200 by 630 image

  Scenario: The host cancels
    Given the host cancels the event
    When a guest opens the invite
    Then they see "This event is canceled"
    And they can't reply

  Scenario: A personal link knows who you are
    Given the host puts "Sam Lee" on the guest list
    When a guest opens their personal link
    Then their name is already filled in as "Sam Lee"

  Scenario: A guest invites a friend
    Given the host puts "Sam Lee" on the guest list
    When a guest opens their personal link
    And they tap "Invite a friend"
    Then the link they share is the plain invite

  Scenario: The event has ended
    When a guest opens the invite
    And they reply "Going" as "Rae Kim" with a party of 2
    And the event ends
    And they come back later
    Then they see "This event has ended"
    And they can't reply

  Scenario: After the party, the invite carries the host's thanks
    When a guest opens the invite
    And the event ends
    And the host leaves a note "Thanks for coming!" with photos at "https://photos.example/nye"
    And they come back later
    Then they see "Thanks for coming!"
    And they see a link "Open photos.example" to "https://photos.example/nye"
    And they can't reply

  Scenario: The link is wrong
    When someone opens an invite that doesn't exist
    Then they see "No invite here"
