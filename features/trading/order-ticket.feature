@trading @order-ticket
Feature: Order ticket

  Background:
    Given the user is on the trade page

  Scenario Outline: Order type controls the ticket fields
    When the user selects the "<orderType>" order type
    Then the ticket offers the "<fillPolicy>" fill policy
    And the expiry field is <expiry>

    Examples:
      | orderType  | fillPolicy   | expiry |
      | Market     | Fill or Kill | hidden |
      | Limit      | Return       | shown  |
      | Stop Limit | Return       | shown  |

  Scenario Outline: Volume below the instrument minimum is rejected
    When the user selects the instrument "<symbol>"
    And the user enters a volume of "<lots>" lots
    Then the ticket requires at least the minimum volume of "<symbol>"

    Examples:
      | symbol | lots  |
      | EURUSD | 0.001 |
      | GBPUSD | 0.001 |
      | USDJPY | 0.001 |
      | XAUUSD | 0.05  |
      | XAGUSD | 0.05  |
      | UKOIL  | 0.05  |

  @smoke
  Scenario Outline: Volume converts to units and margin follows leverage
    When the user selects the instrument "<symbol>"
    And the user enters a volume of "<lots>" lots
    Then the ticket converts "<lots>" lots to units using the contract size of "<symbol>"
    And the estimated margin for "<lots>" lots follows the leverage of "<symbol>"

    Examples:
      | symbol | lots |
      | EURUSD | 0.05 |
      | GBPUSD | 1    |
      | USDJPY | 1    |
      | XAUUSD | 0.1  |
      | XAGUSD | 0.2  |
      | UKOIL  | 1    |

  @market-hours
  Scenario Outline: Order button reflects the trading hours
    When the user selects the instrument "<symbol>"
    Then the order button state matches the trading hours of the instrument

    Examples:
      | symbol |
      | EURUSD |
      | GBPUSD |
      | USDJPY |
      | XAUUSD |
      | XAGUSD |
      | UKOIL  |
