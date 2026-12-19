@navigation
Feature: Side navigation

  Background:
    Given the user is on the trade page

  @smoke
  Scenario Outline: Navigation item opens its page
    When the user opens "<item>" from the side navigation
    Then the "<path>" page is displayed

    Examples:
      | item       | path       |
      | Markets    | markets    |
      | Assets     | assets     |
      | Signal     | signal     |
      | News       | news       |
      | Calendar   | calendar   |
      | Learn      | education  |
      | Copy Trade | copy-trade |
