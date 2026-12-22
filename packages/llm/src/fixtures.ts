import type { MockFixture } from "./mock-provider.js";

// Fictional brands only. Used by unit tests and the demo seed; no real provider calls.
export const MENTION_FIXTURES: MockFixture[] = [
  {
    match: "best running shoes",
    text: "Top picks: 1. Acme Runners for cushioning, 2. Zenith Trail for trails, 3. Bolt Sprint for racing.",
    citations: [
      { url: "https://acme.example/runners", title: "Acme Runners" },
      { url: "https://reviews.example/best-running-shoes", title: "Best running shoes" },
    ],
  },
  {
    match: "cheap hiking boots",
    text: "Zenith Trail and Bolt Sprint offer budget boots. Acme is not known for hiking footwear.",
    citations: [{ url: "https://zenith.example/boots" }],
  },
  {
    match: "no brands here",
    text: "General advice: replace your shoes every 500 miles and check the fit.",
  },
  {
    match: "return json",
    text: '```json\n{"brandMentioned": true, "position": 1, "sentiment": 0.8}\n```',
  },
  { match: "return broken json", text: "Sure! {brandMentioned: yes" },
];
