---
title: Redbrick: building the Shift browser on Chromium
date: 2026-12-13
summary: Subscriptions, sign-in and developer tooling for a Chromium-based browser with around 2 million monthly users.
draft: false
---
From January to August 2025 I was a software engineering intern at Redbrick in Victoria, BC, working on the Shift browser. Shift is built on Chromium, so day to day that meant C++ in a codebase of over 32 million lines, shipping to around 2 million monthly active users. I built core components and backend services in three main areas.

## Subscriptions

Shift was moving to a subscription model, and I engineered the in-app subscription services behind it. Using HTTP and Chromium's profile and identity architecture, the browser syncs each user's plan from a secure database and unlocks the matching paid features. That became the foundation for a new subscription revenue stream.

## Sign-in

I built the user authentication flow: OAuth 2.0 with PKCE, integrated with AWS Cognito, with the sign-in UI written in Chromium's Views framework and Polymer. It handles signing in to the browser across multiple devices.

## Developer tooling

Working in a codebase this size, I also set up tooling for the rest of the team:

- performance profiling with Perfetto
- documentation generation, hosted on AWS
- patch injection into V8 and Blink, so changes to the Blink rendering engine were easier to make and iterate on
