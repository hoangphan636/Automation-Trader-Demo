@account
Feature: Demo account summary

  Rule: The account summary is internally consistent

    Background:
      Given the user is on the trade page

    @smoke
    Scenario: Header figures reconcile
      When the user opens the account summary
      Then equity equals balance plus profit and loss
      And free margin equals equity minus margin used

    Scenario: My Account lists the demo account
      When the user opens My Account
      Then My Account lists the demo account with its leverage

  Rule: The assets page identifies the demo account

    Scenario: Account information matches the demo account
      Given the user is on the assets page
      Then the account information shows the demo account ID
      And the account information shows the demo leverage
