@trading @risk-controls
Feature: Stop loss and take profit on the order ticket

  Background:
    Given the user is on the trade page

  @smoke
  Scenario Outline: Stop loss and take profit follow the quote and drive the risk figures
    When the user selects the instrument "<symbol>"
    And the user chooses the <side> side
    And the user sets a volume of "<lots>" lots with a stop loss of "<stopLoss>" points and a take profit of "<takeProfit>" points
    Then the stop loss and take profit prices follow the <side> quote
    And the potential loss and gain match the <side> entry price distances
    And the risk reward ratio equals the potential gain divided by the potential loss

    Examples:
      | symbol | side | lots | stopLoss | takeProfit |
      | EURUSD | BUY  | 0.1  | 100      | 200        |
      | EURUSD | SELL | 0.1  | 100      | 200        |
      | GBPUSD | BUY  | 0.5  | 150      | 300        |
      | GBPUSD | SELL | 0.5  | 150      | 300        |
      | XAUUSD | BUY  | 0.1  | 500      | 1000       |
      | XAUUSD | SELL | 0.1  | 500      | 1000       |
      | XAGUSD | BUY  | 0.2  | 300      | 600        |
      | UKOIL  | SELL | 1    | 200      | 400        |
