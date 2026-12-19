@trading @records
Feature: Trading records and notifications

  Background:
    Given the user is on the trade page

  Rule: Every record tab shows its columns

    Scenario: Open positions columns
      When the user opens the "Open Positions" records tab
      Then the records tab lists the columns:
        | Column        |
        | Open Date     |
        | Order No.     |
        | Symbol        |
        | Type          |
        | Profit/Loss   |
        | ROI%          |
        | Volume        |
        | Units         |
        | Margin Used   |
        | Entry Price   |
        | Current Price |
        | Take Profit   |
        | Stop Loss     |
        | Swap          |
        | Comment       |
        | Track         |
        | Edit          |
        | Share         |
        | Close         |

    Scenario: Pending orders columns
      When the user opens the "Pending Orders" records tab
      Then the records tab lists the columns:
        | Column        |
        | Open Date     |
        | Order No.     |
        | Symbol        |
        | Type          |
        | Volume        |
        | Units         |
        | Fill Policy   |
        | Expiry        |
        | Expiry Date   |
        | Price         |
        | Current Price |
        | Take Profit   |
        | Stop Loss     |
        | Track         |
        | Edit          |
        | Delete        |

    Scenario: Positions history columns
      When the user opens the "Positions History" records tab
      Then the records tab lists the columns:
        | Column      |
        | Open Date   |
        | Symbol      |
        | Close Date  |
        | Order No.   |
        | Type        |
        | Profit/Loss |
        | Volume      |
        | Units       |
        | Entry Price |
        | Close Price |
        | Take Profit |
        | Stop Loss   |
        | Swap        |
        | Commission  |
        | Remarks     |
        | Comment     |
        | Share       |

    Scenario: Orders and deals columns
      When the user opens the "Orders & Deals" records tab
      Then the records tab lists the columns:
        | Column      |
        | Open Date   |
        | Symbol      |
        | Close Date  |
        | Order No.   |
        | Type        |
        | State       |
        | Volume      |
        | Units       |
        | Fill Policy |
        | Entry Price |
        | Take Profit |
        | Stop Loss   |
        | Profit/Loss |
        | Swap        |
        | Commission  |
        | Remarks     |
        | Comment     |

  Rule: A flat account has no trading records

    @flat-account
    Scenario Outline: Empty record tabs explain that nothing exists yet
      When the user opens the "<tab>" records tab
      Then the records tab states "<message>"

      Examples:
        | tab            | message                             |
        | Open Positions | You have no open positions.         |
        | Pending Orders | You have no pending orders.         |
        | Orders & Deals | You have no orders & deals history. |

    @flat-account
    Scenario: Notifications are empty for positions
      When the user opens the notifications
      Then the notification tabs are available:
        | Tab         |
        | Positions   |
        | System      |
        | Information |
      And the notification list states "No new notifications."

  Rule: History reconciles with the account funding

    Scenario: Balance records add up to the net deposits
      When the user opens the "Positions History" records tab
      Then the balance records add up to the net deposits
