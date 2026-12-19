@instruments
Feature: Instrument catalogue

  Background:
    Given the user is on the trade page

  @smoke
  Scenario Outline: Contract specification matches the test data
    When the user selects the instrument "<symbol>"
    Then the specification matches the catalogue entry for "<symbol>"

    Examples:
      | symbol |
      | EURUSD |
      | GBPUSD |
      | USDJPY |
      | XAUUSD |
      | XAGUSD |
      | UKOIL  |

  Scenario Outline: Trading hours list weekdays only
    When the user selects the instrument "<symbol>"
    Then the trading hours are listed for weekdays only in "GMT +0200"

    Examples:
      | symbol |
      | EURUSD |
      | XAUUSD |
      | UKOIL  |

  Scenario Outline: Watchlist category tab filters instruments
    When the user filters the watchlist by "<category>"
    Then every listed instrument is tagged "<tag>"

    Examples:
      | category    | tag |
      | Forex       | FX  |
      | Commodities | CMD |
