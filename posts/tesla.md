---
title: Tesla: Infotainment
date: 2026-12-13
summary: Interactive UI components, the mobile gamepad games service, and user data reliability across Tesla's fleet.
draft: false
---
Since August 2026 I've been a full-stack software intern on Tesla's Infotainment team in Bellevue, WA. I work in C++ and Qt on the in-car touchscreen software, along with the tools, services and games around it. I shipped features in the 2026 Fall & Holiday releases.

## Rear display controls

I implemented the rear app button to the infotainment media card that gives live control of what's playing on the rear display, from the front central display, extending what the center display can do. So if you have kids who like to mess with the rear display, you now have the POWWA to control what they do on the rear.

## Welcome animation

I also had the opportunity to design the welcome animation for consumer vehicles and when to play it to drivers. Every detail matters at Tesla, and with the intent to make the vehicle appear to **magically know** when to greet you, I developed a system combining user interaction information, and benchmarked against data across the fleet to devise an algorithm for optimal playing times covering about 90% of should-play cases. Overkill? Yes. Small detail? Yes. But, also makes your first impression be magical.

## Mobile gamepad games service

I engineered the firmware services that transmit game state in real time from the vehicle to the mobile device. They carry both static and dynamic metadata, such as language, app selection and which games are installed, so the mobile side stays in parity with the Arcade on the vehicle. 

See it in action here: [article](https://www.notateslaapp.com/news/5187/teslas-holiday-update-turns-your-phone-into-a-game-controller-video)

## User data and profiles

- Engineered end to end Chromium telemetry, for apps such as Theater, the in-vehicle browser, and broader entertainment apps. Introduced first-time diagnostics tooling into web cookies, for the entire web to metal to cloud data pipeline, supporting integrity and authenticity verification on a granular per-ride level. Deployed on both the Robotaxi and wider consumer fleet and supports developer debugging and has improved the reliability of user data in sessions that move between vehicles.
- Diagnosed and architected the service supervisor's cleanup routines for user data persistence, for a speedup of up to 42% and lower corruption rates.
