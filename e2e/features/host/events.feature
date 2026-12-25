Feature: Hosting an event
  Hosts create an event, share the link and watch replies arrive.

  Scenario: A new host creates their first event
    Given a new host signs up as "June Park"
    When they create "Dumpling night" at "Our kitchen" with the "Porch" look
    Then the event page shows "Dumpling night" and "No replies yet"
    And the invite link opens "Dumpling night" hosted by "June Park"

  Scenario: Replies arrive on their own
    Given a new host signs up as "June Park"
    And they create "Lake day" at "Independence Lake" with the "Splash" look
    When a guest named "Ana Ruiz" replies "going" with a party of 3
    Then the host sees "Ana Ruiz" without reloading

  Scenario: One host can't see another's events
    Given a host is throwing "Secret party" at "Somewhere"
    And a new host signs up as "Nosy Ned"
    Then their events don't include "Secret party"
