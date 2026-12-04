Feature: Dispatching shipments

  Scenario: Dispatch a new shipment through delivery
    Given a dispatcher has signed in
    When they create a shipment and assign its vehicle
    And they plan the route and start transit
    And they complete loading, transit and unloading in order
    Then the shipment is delivered

  Scenario: A viewer follows a direct link to shipment creation
    Given a viewer has signed in
    When they open the shipment creation URL
    Then they see a permission denial
