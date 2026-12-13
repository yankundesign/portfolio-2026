/**
 * The playground's own words.
 *
 * RECOGNITIONS: six recognitions colleagues wrote to Yankun at Webex in 2025.
 * Titles, awards and words are verbatim, cut to leave out names (collaborators
 * are never named on this site). `line` is what the wall shows; `full` is the
 * message at length, in the opened view.
 */
export interface Recognition {
  title: string;
  award: string;
  /** Who it is from, by role. Omitted: "Colleague". */
  who?: string;
  line: string;
  full: string;
}

export const RECOGNITIONS: Recognition[] = [
  { title: 'Thank you!', award: 'Play to Win',
    line: `“…it's already changing how I approach building.”`,
    full: `“…made it click in a way I hadn't expected — it's already changing how I approach building. Grateful to have a colleague who's so generous…”` },
  { title: 'Thank you for sharing your learnings!', award: 'Think Really Big',
    line: `“Your willingness to dive into new areas has really inspired our team to explore AI more actively.”`,
    full: `“Thank you for fearlessly exploring AI approaches and sharing valuable learnings with the team. Your willingness to dive into new areas has really inspired our team to explore AI more actively. As the AI pioneer on the team, you're setting a strong example…”` },
  { title: 'CH Agentic AI future is on your hand!', award: 'Play to Win',
    line: `“It's not easy to keep working on UX problems at the same time to try to build/make something with AI.”`,
    full: `“It's not easy to keep working on UX problems at the same time to try to build/make something with AI. I think you lifted up yourself a lot this year and make a big milestone by publishing Figma Plugin using Cursor.”` },
  { title: 'Q3 Shoutout: Admins power AI', award: 'Play to Win',
    line: `“…thank you for your work in Q2 to enable admins to confidently leverage AI…”`,
    full: `“Yankun thank you for your work in Q2 to enable admins to confidently leverage AI to empower their organizations and optimize workflows across Cisco, while shaping tomorrow's AI-driven experiences.”` },
  { title: 'AI Creators Lab: Workflow Wizard Award', award: 'Think Really Big', who: 'Colleague · to three of us',
    line: `“…turned complexity into clarity and building something that actually makes work better. Chef's kiss.”`,
    full: `“Your submission to AI Creators turned complexity into clarity and building something that actually makes work better. Chef's kiss. Thank you for taking the time out of your normal work and raising the bar for what's possible.”` },
  { title: 'Control Hub AI Assistant Features - Feb GA', award: 'Getting to the Finish Line',
    line: `“Your UX design work on the new thread experience, threads and smart search has been truly impressive.”`,
    full: `“Your UX design work on the new thread experience, threads and smart search has been truly impressive. The user experience is seamless and intuitive, and it's clear a lot of thought and effort went into making it great.”` },
];
