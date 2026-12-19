@auth @fresh-session
Feature: Demo account authentication

  Background:
    Given the user opens the login page

  @smoke
  Scenario: Log In stays disabled until both credentials are entered
    When the user enters only the account ID
    Then the Log In button is disabled

  Scenario: Incorrect password is rejected
    When the user logs in with the demo account ID and an incorrect password
    Then the login form shows "Invalid credentials, please try again."

  @smoke
  Scenario: Valid credentials open the trade page
    When the user logs in with the demo credentials
    Then the trade page for the demo account is displayed

  Scenario: Trade page requires a session
    When the user opens the trade page without a session
    Then the user is redirected to the login page
