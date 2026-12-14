---
title: UBC Thunderbots: autonomous soccer robots
date: 2026-12-13
summary: Co-leading the software team behind UBC's RoboCup Small Size League robots, from CI and gameplay AI down to firmware.
draft: false
---
Since September 2023 I've been on UBC Thunderbots, a student team building fully autonomous soccer robots for the RoboCup Small Size League. As software co-lead, I also wrote the software section of our 2026 Team Description Paper. We placed 2nd internationally in Division B at RoboCup 2024. Some of my work this year:

## Faster CI

Our simulated end-to-end tests meant every pull request waited over an hour. I cached runner setup daily (saving 10–20 minutes), added a CI mode that uncaps the simulator's tick rate, and ran simulated tests in parallel after our Bazel 8 migration. The full suite now takes about 15 minutes.

## Gameplay and AI

- Wrote a Jonker-Volgenant solver in C++ for assigning tactics to robots, over 2x faster than existing implementations thanks to SIMD, cache locality and compiler tuning. Profiling with Tracy showed assignment was a small part of the gameplay loop, which pointed future optimization elsewhere.
- Automated weekly releases of our AI with GitHub Actions and changelogs, so our simulator, Thunderscope, can play old agents against new ones and compare them on goals and shot conversion.

## On the robots

This summer I moved down the stack: a trajectory planner to support our new hall sensor hardware stack, that and only replans when the path's shape drifts, plus localization, controller tuning, high-voltage safety firmware and remote flashing with Ansible.