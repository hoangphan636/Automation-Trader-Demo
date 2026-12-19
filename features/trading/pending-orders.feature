@trading @pending-orders
Feature: Pending order ticket

  Background:
    Given the user is on the trade page

  Scenario Outline: Pending order types offer the supported expiry options
    When the user selects the "<orderType>" order type
    And the user opens the expiry options
    Then the expiry options are:
      | Expiry                  |
      | Good Till Canceled      |
      | Good Till Day           |
      | Specified Date and Time |
      | Specified Date          |

    Examples:
      | orderType  |
      | Limit      |
      | Stop       |
      | Stop Limit |
